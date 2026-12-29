package ma.olv6;
import org.springframework.web.bind.annotation.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import java.util.*;
import static ma.olv6.Support.*;
@org.springframework.stereotype.Service
@ConditionalOnProperty(name="service.kind",havingValue="tracking")
class TreeServiceImpl implements TreeService {
 private final RecordStore db;
 TreeServiceImpl(RecordStore db) { this.db=db; }
 public Map<String,Object> get(String id) { return db.get("tree",id); }
 Map<String,Object> obs(Map<String,Object> b) {
  double x=num(b.get("x"),"x"),y=num(b.get("y"),"y");
  Object box=b.get("bbox");
  if(box!=null) {
   var a=list(box);
   if(a.size()!=4 || num(a.get(2),"bbox")<=num(a.get(0),"bbox") || num(a.get(3),"bbox")<=num(a.get(1),"bbox")) throw new IllegalArgumentException("bbox invalide");
  }
  var observation=obj("x",x,"y",y,"bbox",box,"date",date(b,"date"),"parcelId",str(b,"parcelId"));
  if(b.get("ndvi")!=null) {
   double ndvi=num(b.get("ndvi"),"ndvi");
   if(ndvi < -1 || ndvi > 1) throw new IllegalArgumentException("NDVI hors de [-1,1]");
   observation.put("ndvi",ndvi);
  }
  if(b.get("spad")!=null) {
   double spad=num(b.get("spad"),"spad");
   if(spad<0) throw new IllegalArgumentException("SPAD invalide");
   observation.put("spad",spad);
  }
  if(b.get("source")!=null) observation.put("source",str(b,"source"));
  if(b.get("crs")!=null) observation.put("crs",str(b,"crs"));
  return observation;
 }
 double overlap(Object a,Object b) {
  if(a==null || b==null) return 0;
  var x=list(a); var y=list(b);
  double x0=num(x.get(0),"bbox"),y0=num(x.get(1),"bbox"),x1=num(x.get(2),"bbox"),y1=num(x.get(3),"bbox");
  double u0=num(y.get(0),"bbox"),v0=num(y.get(1),"bbox"),u1=num(y.get(2),"bbox"),v1=num(y.get(3),"bbox");
  double intersection=Math.max(0,Math.min(x1,u1)-Math.max(x0,u0))*Math.max(0,Math.min(y1,v1)-Math.max(y0,v0));
  return intersection/((x1-x0)*(y1-y0)+(u1-u0)*(v1-v0)-intersection);
 }
 @SuppressWarnings("unchecked")
 public synchronized Map<String,Object> add(String id,Map<String,Object> b) {
  var o=obs(b); Map<String,Object> tree;
  try { tree=db.get("tree",id); } catch(RecordStore.Missing e) { tree=obj("tree_id",id,"observations",new ArrayList<Map<String,Object>>()); }
  var history=(List<Map<String,Object>>)tree.get("observations");
  if(!history.isEmpty() && !history.get(0).get("parcelId").equals(o.get("parcelId"))) throw new IllegalArgumentException("Parcelle différente");
  history.removeIf(h->h.get("date").equals(o.get("date")));
  history.add(o); history.sort(Comparator.comparing(h->(String)h.get("date")));
  db.put("tree",id,tree); return tree;
 }
 @SuppressWarnings("unchecked")
 public synchronized Map<String,Object> associate(Map<String,Object> b) {
  String parcel=str(b,"parcelId"),day=date(b,"date");
  double max=b.containsKey("maxDistance")?num(b.get("maxDistance"),"maxDistance"):3;
  if(max<=0) throw new IllegalArgumentException("Distance invalide");
  List<Map<String,Object>> current=new ArrayList<>();
  for(Object v:list(b.get("observations"))) {
   var o=new HashMap<>(map(v)); o.put("parcelId",parcel); o.put("date",day); current.add(obs(o));
  }
  List<Map<String,Object>> prev=new ArrayList<>();
  for(var tree:db.all("tree")) {
   var hist=(List<Map<String,Object>>)tree.get("observations");
   hist.stream().filter(o->parcel.equals(o.get("parcelId")) && ((String)o.get("date")).compareTo(day)<0)
    .max(Comparator.comparing(o->(String)o.get("date"))).ifPresent(o->prev.add(obj("id",tree.get("tree_id"),"obs",o)));
  }
  record Pair(int i,int j,double distance,double overlap) {}
  List<Pair> pairs=new ArrayList<>();
  for(int i=0;i<prev.size();i++) for(int j=0;j<current.size();j++) {
   var a=map(prev.get(i).get("obs")); var c=current.get(j);
   double d=Math.hypot(num(a.get("x"),"x")-num(c.get("x"),"x"),num(a.get("y"),"y")-num(c.get("y"),"y"));
   if(d<=max) pairs.add(new Pair(i,j,d,overlap(a.get("bbox"),c.get("bbox"))));
  }
  pairs.sort(Comparator.comparingDouble(Pair::distance).thenComparing(Comparator.comparingDouble(Pair::overlap).reversed()).thenComparingInt(Pair::i).thenComparingInt(Pair::j));
  Set<Integer> used=new HashSet<>(); Map<Integer,Pair> matched=new HashMap<>();
  for(var p:pairs) if(!used.contains(p.i()) && !matched.containsKey(p.j())) { used.add(p.i()); matched.put(p.j(),p); }
  List<Map<String,Object>> result=new ArrayList<>();
  for(int j=0;j<current.size();j++) {
   var m=matched.get(j); String id=m==null?id():(String)prev.get(m.i()).get("id");
   var entry=obj("parcelId",parcel,"date",day,"x",current.get(j).get("x"),"y",current.get(j).get("y"),"bbox",current.get(j).get("bbox"));
   if(current.get(j).containsKey("ndvi")) entry.put("ndvi",current.get(j).get("ndvi"));
   for(String key:List.of("spad","source","crs")) if(current.get(j).containsKey(key)) entry.put(key,current.get(j).get(key));
   add(id,entry);
   final int index=j;
   var candidates=pairs.stream().filter(p->p.j()==index).map(p->prev.get(p.i()).get("id")).toList();
   result.add(obj("tree_id",id,"observation_index",j,"distance",m==null?null:m.distance(),"iou",m==null?null:m.overlap(),"ambiguous_previous_ids",candidates.size()>1?candidates:List.of()));
  }
  return obj("correspondences",result);
 }
}
