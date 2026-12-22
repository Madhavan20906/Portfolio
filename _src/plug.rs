// Written for this site: records real LSMDB recoveries.
// Copy into LSMDB/examples/ and run: cargo run --release --example plug > plug.json
//
// Cut the power after every possible number of file-system operations and record
// what the real engine recovers, with fsync per write and without it.
// Each row is [writes acknowledged, writes found after the crash].
use lsmdb::{Db, FaultFs, Options, ReadOptions, WriteBatch, WriteOptions};
use std::sync::Arc;
fn opts(fs: &FaultFs) -> Options { let mut o = Options::default(); o.fs = Arc::new(fs.clone()); o }
fn run(sync: bool) -> Vec<String> {
    let mut rows = vec![];
    const WRITES: usize = 40;
    let mut cut = 0u64;
    loop {
        let fs = FaultFs::new(7);
        fs.set_torn_writes(true);
        fs.power_off_after(cut);
        let mut acked = 0;
        let mut finished = false;
        if let Ok(db) = Db::open("/db", opts(&fs)) {
            for i in 0..WRITES {
                let mut b = WriteBatch::new();
                b.put(format!("w{i:03}").as_bytes(), b"kept");
                if db.write(b, WriteOptions { sync }).is_err() { break; }
                acked += 1;
            }
            finished = acked == WRITES;
            fs.power_off_after(0);
            drop(db);
        }
        fs.crash();
        let db = Db::open("/db", opts(&fs)).expect("recovers");
        let mut it = db.iter(ReadOptions::default()).unwrap();
        it.seek_to_first();
        let mut found = vec![];
        while it.valid() { found.push(String::from_utf8(it.key().to_vec()).unwrap()); it.next(); }
        // Whatever survives must be a prefix: no holes, nothing out of order.
        assert!(found.iter().enumerate().all(|(i, k)| *k == format!("w{i:03}")));
        rows.push(format!("[{acked},{}]", found.len()));
        if finished { return rows; }
        cut += 1;
    }
}
fn main() {
    println!("{{\"fsync\":[{}],\n\"none\":[{}]}}", run(true).join(","), run(false).join(","));
}
