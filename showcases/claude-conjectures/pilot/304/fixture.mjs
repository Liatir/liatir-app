// Artificial formatting examples only. Neither file contains biological observations.
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
const fields = ['ITYPE_N', 'DTYPE_N', 'SRC_GENE', 'NB_EXONS', 'SVTYPE'];
const lines = [
  '##fileformat=VCFv4.2', '##reference=artificial-304', '##contig=<ID=mock,length=10000>',
  ...fields.map(k => '##INFO=<ID=' + k + ',Number=1,Type=String,Description="Synthetic">'),
  '#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\tPRIVATE_TEST_SAMPLE'
];
function row(pos, type, gene, hits, alt = 'SYNTHETICALTTOKEN', filter = 'PASS') {
  const ins = type === 'INS';
  const tags = [(ins ? 'ITYPE_N' : 'DTYPE_N') + '=PSD', 'SVTYPE=' + type, 'OTHER=PRIVATE_TEST_TAG'];
  if (gene) tags.push('SRC_GENE=' + gene);
  if (hits) tags.push('NB_EXONS=' + hits);
  lines.push(['mock', pos, 'PRIVATE_TEST_ID', ins ? 'X' : 'SYNTHETICREFTOKEN',
    ins ? alt : 'X', '.', filter, tags.join(';'), 'GT', 'PRIVATE_TEST_GENOTYPE'].join('\t'));
}
row(2, 'INS', 'GROUP_TEST_A', 2);
row(2, 'INS', 'GROUP_TEST_A', 2);
row(3, 'INS', 'GROUP_TEST_A', 1);
row(4, 'INS', 'GROUP_TEST_B', 3, '<INS>');
row(5, 'INS', null, null, 'X,Y', '.');
row(6, 'DEL', 'GROUP_TEST_C', 1);
row(7, 'DEL', 'GROUP_TEST_C,GROUP_TEST_D', 2, undefined, 'LowQual');
lines.push('mock\t8\t.\tX\t<INS>\t.\tPASS\tITYPE_N=OTHER;NOTE=PSD');
const data = lines.join('\n') + '\n';
writeFileSync(join(out, 'fixture.bin'), gzipSync(data));
writeFileSync(join(out, 'malformed.bin'), gzipSync(data + 'PRIVATE_TEST_BAD_ROW\n'));

// Minimal TBI metadata fixture, with no random-access payload.
const index = Buffer.alloc(36 + 5 + 8);
index.write('TBI\x01');
[1, 2, 1, 2, 0, 35, 0, 5].forEach((value, i) => index.writeInt32LE(value, 4 + 4*i));
index.write('mock\0', 36);
writeFileSync(join(out, 'testindex.bin'), gzipSync(index));
