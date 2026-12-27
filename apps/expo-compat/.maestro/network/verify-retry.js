const response = http.get("http://127.0.0.1:45318/__fixture/results");
const writes = json(response.body);
if (writes.length < 2) throw new Error("Expected a write and a retry");
const first = writes[0];
const retry = writes[writes.length - 1];
if (first.revision !== 2 || first.replayed || retry.dropped
    || writes.slice(0, -1).some((write) => !write.dropped)
    || writes.slice(1).some((write) => !write.replayed)
    || writes.some((write) => !write.sameKeyAsFirst || write.revision !== first.revision
      || write.balance !== first.balance || write.matchingExpenses !== 1)) {
  throw new Error("The retry did not confirm exactly one expense using the same key");
}
