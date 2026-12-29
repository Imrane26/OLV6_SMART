package ma.olv6;
import org.springframework.web.bind.annotation.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import java.util.*;
import static ma.olv6.Support.*;
@org.springframework.stereotype.Service
@ConditionalOnProperty(name="service.kind",havingValue="risk")
class RiskServiceImpl implements RiskService {
 private final RecordStore db;
 RiskServiceImpl(RecordStore db) { this.db=db; }
 public Map<String,Object> history(String id) {
  return obj("tree_id",id,"history",db.all("risk").stream().filter(r->id.equals(r.get("tree_id"))).sorted(Comparator.comparing(r->(String)r.get("date"))).toList());
 }
 public synchronized Map<String,Object> evaluate(Map<String,Object> b) {
  String tree=str(b,"tree_id"),day=date(b,"date");
  var indicators=map(b.get("indicators")); double sum=0; int count=0;
  for(String k:List.of("crown_loss","vigor_loss","image_distance")) if(indicators.containsKey(k)) {
   double v=num(indicators.get(k),k); if(v<0||v>1) throw new IllegalArgumentException("Indicateur hors [0,1]");
   sum+=v; count++;
  }
  if(count==0) throw new IllegalArgumentException("Indicateur requis");
  double value=sum/count, threshold=num(b.getOrDefault("threshold",0.6),"threshold");
  Object pv=b.getOrDefault("persistence",2);
  if(!(pv instanceof Integer)) throw new IllegalArgumentException("Persistance entière requise");
  int persistence=(Integer)pv;
  if(threshold<0||threshold>1||persistence<1||persistence>100) throw new IllegalArgumentException("Seuil ou persistance invalide");
  boolean seasonal=Boolean.TRUE.equals(b.get("seasonal"));
  var previous=db.all("risk").stream().filter(r->tree.equals(r.get("tree_id")) && ((String)r.get("date")).compareTo(day)<0 && !Boolean.TRUE.equals(r.get("seasonal")))
   .sorted(Comparator.comparing((Map<String,Object> r)->(String)r.get("date")).reversed()).limit(persistence-1).toList();
  boolean candidate=value>=threshold && previous.size()==persistence-1 && previous.stream().allMatch(r->num(r.get("score"),"score")>=threshold);
  String status=seasonal?"variation_saisonniere":candidate?"candidate_a_inspecter":"surveillance";
  var result=obj("tree_id",tree,"date",day,"score",value,"status",status,"seasonal",seasonal,"indicators",indicators,"threshold",threshold,"persistence",persistence);
  db.put("risk",tree+":"+day,result); return result;
 }
}