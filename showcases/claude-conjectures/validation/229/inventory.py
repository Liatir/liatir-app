"""Rebuild descriptive inventory tables offline. Never opens sequence data."""
from pathlib import Path
import collections
import csv
import re

root = Path(__file__).resolve().parents[2]
db = root / "datasets" / "229"


def read(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def write(name, rows):
    with (db / name).open("w", encoding="utf-8", newline="") as stream:
        out = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator="\n")
        out.writeheader()
        out.writerows(rows)


def group(name):
    genus = name.split()[0]
    if genus in ("Spea", "Scaphiopus"):
        return "America"
    if genus == "Pelobates":
        return "Europe"
    if genus in ("Leptobrachium", "Oreolalax", "Scutiger", "Leptobrachella", "Megophrys", "Boulenophrys"):
        return "Asia"
    return "comparison"


def index(name, key):
    rows = read(db / name)
    records = {row[key]: row for row in rows}
    assert len(rows) == len(records)
    return records


runs = index("runs.csv", "Run")
ena = index("ena.csv", "run_accession")
bio = index("biosamples.csv", "biosample")
assemblies = index("assemblies.csv", "assembly")
assert runs.keys() == ena.keys()
start = read(root / "datasets" / "brca1-inputs.csv")
source = {row["accession"] for row in start if row["role"] == "source"}
projects = {key for key in source if key.startswith("PRJ")}
source_samples = {runs[k]["BioSample"] for k in source if k in runs}
source_samples.update(assemblies[k]["sample"] for k in source if k in assemblies)
source_projects = projects | {runs[k]["BioProject"] for k in source if k in runs}
source_projects.update(assemblies[k]["project"] for k in source if k in assemblies)
hash_groups = collections.defaultdict(list)
for key, run in runs.items():
    if run["ReadHash"] != "NA":
        hash_groups[run["ReadHash"]].append(key)
pan = {"Leptobrachium guangxiense": "59205476", "Leptobrachium promustache": "59205506",
       "Leptobrachium tengchongense": "59206043"}
leads = {"SRR12518579": "short fragments only", "SRR36744732": "source overlap and data-use review",
         "SRR28842282": "assembly link and cohort overlap", "SRR28842292": "assembly link and cohort overlap",
         "SRR28842296": "assembly link and cohort overlap"}
development = {"GCA_036172795.1", "GCF_027358695.1"}


def classify(key, sample, project, species, strategy):
    if group(species) == "comparison":
        return "source control", "exposed comparator"
    if key in source:
        return "source", "named or expanded range"
    if project in projects:
        return "source project", "expanded project, exact use uncertain"
    if key in leads:
        return ("candidate" if key in ("SRR12518579", "SRR36744732") else "unresolved"), leads[key]
    if sample == "SAMN53833624":
        return "technical", "same as SRR36744732"
    if project == "PRJNA1106242":
        return "unresolved", "block with same-species long library"
    if project == "PRJDB44417":
        return "technical", "read hash mirror of PRJNA1444694"
    if sample in source_samples:
        return "technical", "same source BioSample"
    if project in source_projects:
        return "technical", "source project, donor overlap unverified"
    if key == "SRR13345317":
        return "unresolved", "collection near source RNA, no voucher match"
    if strategy != "WGS":
        return "unresolved", "no eligible untargeted genome established"
    return "unresolved", "no validated donor, exposure or nuclear depth"


def block(sample, project, species, name):
    if "SH120505_0517" in name:
        return "SH120505_0517"
    if "aMegMon1" in name or project == "PRJNA1570421":
        return "aMegMon1"
    if project == "PRJNA1106242":
        return "possible-" + pan[species]
    if project in ("PRJNA1013362", "PRJNA998855") or sample == "SAMN33386125":
        return "HBS135690"
    if project == "PRJDB44417":
        return "SAMN56761987-mirror"
    return sample


alloc = {}
for key, row in {**runs, **assemblies}.items():
    run = key in runs
    project, sample, species, method, name = (row[k] for k in (
        ("BioProject", "BioSample", "ScientificName", "LibraryStrategy", "SampleName") if run else
        ("project", "sample", "species", "tech", "name")))
    owner = bio[sample]["owner"]
    role, reason = classify(key, sample, project, species, method)
    peers = hash_groups[row["ReadHash"]] if run else []
    rights = "public archive"
    if re.search("G10K|Vertebrate Genomes Project|VGP", owner + name + row.get("submitter", ""), re.I):
        rights += " + VGP review"
    if key.startswith("GCF"):
        rights += " + RefSeq"
    alloc[key] = dict(record=key, project=project, sample=sample, species=species, group=group(species),
                      block=block(sample, project, species, name), role=role, reason=reason,
                      matching_read_hash="|".join(p for p in peers if p != key) or "NA",
                      rights_check=rights, independent="no")
write("allocation.csv", list(alloc.values()))
children = [dict(project=r["project"], run=k, strategy=runs[k]["LibraryStrategy"],
                 named_run="yes" if k in source else "no")
            for k, r in alloc.items() if k in runs and r["project"] in projects]
write("project-runs.csv", children)
register = []
for r in start:
    key = r["accession"]
    if key in projects:
        row = dict.fromkeys(next(iter(alloc.values())), "NA")
        row.update(record=key, project=key, role="source project", reason="see project-runs.csv",
                   group="Asia", rights_check="per run", independent="no")
    else:
        row = alloc[key if key in alloc else key + ".1"]
    register.append(dict(original=key, material=r["material"], original_role=r["role"], **row))
write("register.csv", register)
write("development.csv", [row for key, row in alloc.items() if key in development])
challenge = [dict(**alloc[k], possible_figshare_file=pan.get(alloc[k]["species"], "NA"))
             for k in leads]
cn = read(db / "cnp-donor.csv")
assert {r["sample"] for r in cn} == {"CNS0950950"} and len(cn) == 5
challenge.append(dict(record="CNA0105940", project="CNP0005050", sample="CNS0950950",
                      species="Oreolalax rhodostigmatus", group="Asia", block="CNS0950950",
                      role="unresolved", reason="source RNA, donor and lab overlap review",
                      matching_read_hash="NA", rights_check="CNGB terms pending",
                      independent="no", possible_figshare_file="NA"))
write("challenge.csv", challenge)
# Prespecify a reserve order by ID, outside the query and comparator genera.
available = []
for r in sorted(read(db / "control-leads.csv"), key=lambda r: int(r["gene"])):
    if r["assembly"] == "NA" or r["species"].split()[0] in ("Xenopus", "Ascaphus", "Microcaecilia", "Bombina", "Bufo"):
        continue
    available.append(dict(**r, rank=len(available)+1, panel="reserve" if len(available)>=20 else "first screen"))
write("withheld.csv", available)


def fastq(key):
    value = ena[key]["fastq_bytes"]
    return sum(map(int, value.split(";"))) if value != "NA" else None


summary = []
for area in ("America", "Europe", "Asia", "comparison"):
    rows = [r for r in register if r["group"] == area and r["original_role"] == "source"
            and r["record"] not in projects]
    for material in ("RNA", "DNA", "assembly or proteins"):
        part = [r for r in rows if ("RNA" if "RNA" in r["material"] else "DNA"
                if "DNA" in r["material"] else "assembly or proteins") == material]
        rr = [r["record"] for r in part if r["record"] in runs]
        summary.append(dict(group=area, material=material, source_records=len(part),
                       sample_ids=len({r["sample"] for r in part}), species_labels=len({r["species"] for r in part}),
                       known_read_hashes=len({runs[k]["ReadHash"] for k in rr} - {"NA"}) if rr else "NA",
                       listed_fastq_bytes=sum(fastq(k) or 0 for k in rr) if rr else "NA",
                       unpriced_fastq=sum(fastq(k) is None for k in rr) if rr else "NA"))
write("source-counts.csv", summary)
assert len(register) == len({r["original"] for r in register}) == 146
assert len(children) == 68 and sum(r["named_run"] == "yes" for r in children) == 5
assert len(alloc) == 802 and len(available) >= 20
assert len(hash_groups[runs["SRR6265740"]["ReadHash"]]) == 2
assert not development.intersection(leads)
print(len(register), "input records,", len(alloc), "archive records,", len(available), "unqualified controls")
