package ma.olv6;

import java.util.List;
import java.util.Map;
import java.util.HashMap;
import org.junit.jupiter.api.Test;
import static ma.olv6.Support.obj;
import static org.junit.jupiter.api.Assertions.*;

class ChangeHistoryTests {
 static class MemoryStore implements RecordStore {
  final Map<String,Map<String,Object>> records=new HashMap<>();
  public Map<String,Object> get(String kind,String id) { return records.get(id); }
  public List<Map<String,Object>> all(String kind) { return List.copyOf(records.values()); }
  public void put(String kind,String id,Map<String,Object> value) { records.put(id,value); }
 }
 @Test void returnsRecentSavedJobsIncludingOlderRecords() {
  var store=new MemoryStore();
  store.put("job","old",obj("job_id","old","dateTo","2024-01-01"));
  store.put("job","new",obj("job_id","new","dateTo","2025-01-01","createdAt","2026-01-01T00:00:00Z"));
  var service=new ChangeServiceImpl(store, body->Map.of());
  assertEquals("new",service.list().get(0).get("job_id"));
  assertEquals(2,service.list().size());
 }

 @Test void savesCreationTimeWithAnalysis() {
  var store=new MemoryStore();
  var service=new ChangeServiceImpl(store, body->obj("trees",List.of()));
  var job=service.analyze(obj("parcelId","P1","dateFrom","2024-01-01","dateTo","2025-01-01"));
  assertNotNull(job.get("createdAt"));
  assertEquals(job,store.get("job",(String)job.get("job_id")));
 }
}
