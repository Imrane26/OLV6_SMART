package ma.olv6;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

@Repository
public class Records implements RecordStore {
 private final StoredRecordRepository repository;
 private final ObjectMapper json;
 public Records(StoredRecordRepository repository,ObjectMapper json) {
  this.repository=repository; this.json=json;
 }
 private Map<String,Object> decode(String s) {
  try { return json.readValue(s,new TypeReference<Map<String,Object>>(){}); }
  catch(Exception e) { throw new IllegalStateException(e); }
 }
 @Override @Transactional(readOnly=true)
 public Map<String,Object> get(String kind,String id) {
  return repository.findById(new RecordKey(kind,id)).map(r->decode(r.getPayload())).orElseThrow(Missing::new);
 }
 @Override @Transactional(readOnly=true)
 public List<Map<String,Object>> all(String kind) {
  return repository.findByKind(kind).stream().map(r->decode(r.getPayload())).toList();
 }
 @Override @Transactional
 public void put(String kind,String id,Map<String,Object> value) {
  try {
   String payload=json.writeValueAsString(value);
   var key=new RecordKey(kind,id);
   var record=repository.findById(key).orElseGet(()->new StoredRecord(key,payload));
   record.setPayload(payload);
   repository.saveAndFlush(record);
  } catch(com.fasterxml.jackson.core.JsonProcessingException e) { throw new IllegalArgumentException(e); }
 }
}
