package ma.olv6;
import org.springframework.web.bind.annotation.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import java.util.*;
import static ma.olv6.Support.*;
@org.springframework.stereotype.Service
@ConditionalOnProperty(name="service.kind",havingValue="inspection")
class InspectionServiceImpl implements InspectionService {
 private final RecordStore db;
 InspectionServiceImpl(RecordStore db) { this.db=db; }
 public Map<String,Object> create(Map<String,Object> b) {
  var trees=list(b.get("tree_ids")); if(trees.isEmpty() || trees.stream().anyMatch(t->!(t instanceof String s) || s.isBlank())) throw new IllegalArgumentException("tree_ids invalide");
  String id=id(); var mission=obj("inspection_id",id,"tree_ids",new ArrayList<>(new LinkedHashSet<>(trees)),"status","planned","itinerary",b.getOrDefault("itinerary",List.of()),"confirmations",new ArrayList<>());
  db.put("inspection",id,mission); return mission;
 }
 public Map<String,Object> get(String id) { return db.get("inspection",id); }
 public Map<String,Object> labels() { return obj("labels",db.all("label")); }
 public synchronized Map<String,Object> confirm(String id,Map<String,Object> b) {
  var mission=db.get("inspection",id); var trees=list(mission.get("tree_ids"));
  String tree=str(b,"tree_id"),label=str(b,"label");
  if(!trees.contains(tree)||!List.of("sain","stresse","mort").contains(label)) throw new IllegalArgumentException("Arbre ou label invalide");
  String decision=id();
  var confirmation=obj("decision_id",decision,"tree_id",tree,"label",label,"date",date(b,"date"),"photos",b.getOrDefault("photos",List.of()),"notes",b.getOrDefault("notes",""));
  var confirmations=list(mission.get("confirmations")); confirmations.add(confirmation);
  Set<Object> done=new HashSet<>(); for(Object c:confirmations) done.add(map(c).get("tree_id"));
  mission.put("status",done.containsAll(trees)?"completed":"in_progress");
  db.put("inspection",id,mission); confirmation.put("inspection_id",id); db.put("label",decision,confirmation); return mission;
 }
}