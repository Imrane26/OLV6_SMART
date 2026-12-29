package ma.olv6;
import org.springframework.web.bind.annotation.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.client.RestClient;
import java.util.*;
import static ma.olv6.Support.*;
@org.springframework.stereotype.Service
@ConditionalOnProperty(name="service.kind",havingValue="change")
class ChangeServiceImpl implements ChangeService {
 private final RecordStore db;
 private final WorkerClient worker;
 ChangeServiceImpl(RecordStore db,WorkerClient worker) { this.db=db; this.worker=worker; }
 public Map<String,Object> analyze(Map<String,Object> b) {
  String from=date(b,"dateFrom"),to=date(b,"dateTo"),parcel=str(b,"parcelId");
  if(from.compareTo(to)>=0) throw new IllegalArgumentException("Dates invalides");
  var result=worker.analyze(b);
  String id=id(); var job=obj("job_id",id,"parcelId",parcel,"dateFrom",from,"dateTo",to,
      "createdAt",java.time.Instant.now().toString(),"result",result);
  db.put("job",id,job); return job;
 }
 public Map<String,Object> get(String id) { return db.get("job",id); }
 public List<Map<String,Object>> list() {
  return db.all("job").stream().sorted(Comparator.comparing(
      (Map<String,Object> j)->String.valueOf(j.getOrDefault("createdAt",j.getOrDefault("dateTo","")))).reversed())
      .toList();
 }
}
