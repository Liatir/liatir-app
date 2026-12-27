#!/usr/bin/env bash
# The Plugin bridge in 1.2.0 does not dispatch lia_http_request. Build the actual
# API Connector with stdin/stdout in place of its desktop command registration.
set -euo pipefail
src=$1
mkdir -p connector/src
# A Windows export may convert LF to CRLF. Verify the canonical Git blob.
sed 's/\r$//' "$src" > connector/network.rs
src=connector/network.rs
[ "$(git hash-object "$src")" = 72d1286ac7b5c4ece18cf54f9e59f6d1ea8972b6 ] || { echo "Unexpected API Connector source" >&2; exit 1; }
cat > connector/Cargo.toml <<'EOF'
[package]
name = "study-connector"
version = "1.0.0"
edition = "2021"
[dependencies]
serde = { version = "=1.0.228", features = ["derive"] }
serde_json = "1"
reqwest = { version = "=0.12.24", default-features = false, features = ["stream", "rustls-tls"] }
url = "=2.5.7"
tokio = { version = "=1.48.0", features = ["macros","time","rt","net","io-util","sync"] }
EOF
sed '/^use tauri::/d; /^#\[tauri::command\]/d; /^pub fn lia_http_request_cancel/,$d' "$src" > connector/src/main.rs
cat >> connector/src/main.rs <<'EOF'
#[tokio::main(flavor = "current_thread")]
async fn main() {
    let request: HttpRequestInput = serde_json::from_reader(std::io::stdin()).unwrap();
    let result = lia_http_request(request).await;
    println!("{}", serde_json::to_string(&result).unwrap());
}
EOF
cargo build --manifest-path connector/Cargo.toml -j 6
install connector/target/debug/study-connector /usr/local/bin/
sha256sum "$src" connector/Cargo.lock /usr/local/bin/study-connector
