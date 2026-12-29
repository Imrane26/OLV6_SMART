package ma.olv6;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

/** Read-only view. The parcel list comes from the authenticated account, never the request. */
@Service
@ConditionalOnProperty(name="service.kind",havingValue="auth")
class FarmDataService {
 private final RestClient client;
 private final ObjectMapper json;
 FarmDataService(ObjectMapper json,@Value("${auth.data-gateway:http://api-gateway:18080}") String gateway) {
  this.json=json;
  var http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
  var factory=new JdkClientHttpRequestFactory(http);
  factory.setReadTimeout(Duration.ofSeconds(20));
  client=RestClient.builder().baseUrl(gateway).requestFactory(factory).build();
 }
 private Map<String,Object> fetch(String path,String token) {
  String body=client.get().uri(path).header("Authorization",token).retrieve().body(String.class);
  try { return json.readValue(body,new TypeReference<Map<String,Object>>(){}); }
  catch(Exception e) { throw new org.springframework.web.client.RestClientException("Réponse invalide",e); }
 }
 Map<String,Object> read(String token,List<String> parcels) {
  if(parcels.isEmpty()) return Map.of("trees",List.of(),"scores",List.of(),"inspections",List.of(),"jobs",List.of(),"parcels",parcels);
  return scope(parcels,fetch("/tracking/api/trees",token),fetch("/risk/api/risk-scores",token),
      fetch("/inspections/api/inspections",token),fetch("/changes/api/tree-changes/jobs",token));
 }
 private static List<Map<String,Object>> rows(Object value) {
  if(!(value instanceof List<?> list)) return List.of();
  return list.stream().filter(v->v instanceof Map<?,?>).map(Support::map).toList();
 }
 static Map<String,Object> scope(List<String> parcels,Map<String,Object> tracking,Map<String,Object> risk,
                                 Map<String,Object> inspection,Map<String,Object> changes) {
  Set<String> allowed=new HashSet<>(parcels), ids=new HashSet<>();
  List<Map<String,Object>> trees=new ArrayList<>();
  for(var tree:rows(tracking.get("trees"))) {
   var observations=rows(tree.get("observations")).stream().filter(o->allowed.contains(o.get("parcelId"))).toList();
   if(tree.get("tree_id") instanceof String id && !observations.isEmpty()) {
    ids.add(id); trees.add(Map.of("tree_id",id,"observations",observations));
   }
  }
  var scores=rows(risk.get("scores")).stream().filter(r->ids.contains(r.get("tree_id"))).toList();
  List<Map<String,Object>> missions=new ArrayList<>();
  for(var mission:rows(inspection.get("inspections"))) {
   if(!(mission.get("tree_ids") instanceof List<?> ts) || ts.isEmpty() || !ids.containsAll(ts)) continue;
   var safe=new LinkedHashMap<String,Object>();
   for(String key:List.of("inspection_id","tree_ids","status")) if(mission.containsKey(key)) safe.put(key,mission.get(key));
   safe.put("confirmations",rows(mission.get("confirmations")).stream().filter(c->ids.contains(c.get("tree_id"))).toList());
   missions.add(safe);
  }
  List<Map<String,Object>> jobs=new ArrayList<>();
  for(var job:rows(changes.get("jobs"))) {
   if(!allowed.contains(job.get("parcelId")) || !(job.get("result") instanceof Map<?,?>)) continue;
   var result=Support.map(job.get("result"));
   var safeTrees=rows(result.get("trees")).stream().filter(t->ids.contains(t.get("tree_id"))).toList();
   if(safeTrees.isEmpty()) continue;
   var safe=new LinkedHashMap<String,Object>();
   for(String key:List.of("job_id","parcelId","dateFrom","dateTo","createdAt")) if(job.containsKey(key)) safe.put(key,job.get(key));
   safe.put("result",Map.of("trees",safeTrees)); jobs.add(safe);
  }
  return Map.of("parcels",parcels,"trees",trees,"scores",scores,"inspections",missions,"jobs",jobs);
 }
}
