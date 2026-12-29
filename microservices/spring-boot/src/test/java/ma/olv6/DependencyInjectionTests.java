package ma.olv6;
import org.junit.jupiter.api.Test;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
import static org.junit.jupiter.api.Assertions.*;
import static ma.olv6.Support.*;

class DependencyInjectionTests {
 static class MemoryStore implements RecordStore {
  final Map<String,Map<String,Object>> data=new HashMap<>();
  public Map<String,Object> get(String kind,String id) {
   var value=data.get(kind+":"+id);
   if(value==null) throw new Missing();
   return value;
  }
  public List<Map<String,Object>> all(String kind) {
   return data.entrySet().stream().filter(e->e.getKey().startsWith(kind+":")).map(Map.Entry::getValue).toList();
  }
  public void put(String kind,String id,Map<String,Object> value) { data.put(kind+":"+id,value); }
 }
 @Test void changeServiceAcceptsReplacementWorkerAndStore() {
  var store=new MemoryStore();
  WorkerClient worker=body->obj("trees",List.of(obj("tree_id","T1")));
  ChangeService service=new ChangeServiceImpl(store,worker);
  var job=service.analyze(obj("parcelId","P1","dateFrom","2024-01-01","dateTo","2025-01-01"));
  assertEquals(job,service.get((String)job.get("job_id")));
  assertEquals(1,store.all("job").size());
 }
 @Test void invalidDatesDoNotCallWorker() {
  var called=new AtomicBoolean();
  WorkerClient worker=body->{ called.set(true); return Map.of(); };
  ChangeService service=new ChangeServiceImpl(new MemoryStore(),worker);
  assertThrows(IllegalArgumentException.class,()->service.analyze(obj("parcelId","P1","dateFrom","2025-01-01","dateTo","2024-01-01")));
  assertFalse(called.get());
 }
}
