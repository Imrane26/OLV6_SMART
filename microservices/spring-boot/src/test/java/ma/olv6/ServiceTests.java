package ma.olv6;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import static org.junit.jupiter.api.Assertions.*;
import static ma.olv6.Support.*;
import java.util.*;
@SpringBootTest(properties={"service.kind=tracking","spring.datasource.url=jdbc:h2:mem:tracking-test;DB_CLOSE_DELAY=-1"})
class ServiceTests {
 @Autowired Records db;
 @Autowired TreeService trees;
 @Test void stableIdentity() {
  var a=trees.associate(obj("parcelId","P1","date","2024-01-01","observations",List.of(obj("x",10,"y",20))));
  String id=(String)map(list(a.get("correspondences")).get(0)).get("tree_id");
  var b=trees.associate(obj("parcelId","P1","date","2025-01-01","observations",List.of(obj("x",10.5,"y",20))));
  assertEquals(id,map(list(b.get("correspondences")).get(0)).get("tree_id"));
  assertEquals(2,list(db.get("tree",id).get("observations")).size());
 }
 @Test void observationStoresOptionalNdvi() {
  var observation=obj("parcelId","P-NDVI","date","2025-03-01","x",10,"y",20,"ndvi",0.64);
  var tree=trees.add("T-NDVI",observation);
  assertEquals(0.64, (Double)map(list(tree.get("observations")).get(0)).get("ndvi"), 0.00001);
  observation.put("ndvi", 2);
  assertThrows(IllegalArgumentException.class,()->trees.add("T-NDVI",observation));
 }
 @Test void riskPersistence() {
  var risk=new RiskServiceImpl(db);
  var b=obj("tree_id","T1","date","2024-01-01","indicators",obj("crown_loss",0.8));
  assertEquals("surveillance",risk.evaluate(b).get("status"));
  b.put("date","2025-01-01");
  assertEquals("candidate_a_inspecter",risk.evaluate(b).get("status"));
  b.put("date","2026-01-01"); b.put("seasonal",true);
  assertEquals("variation_saisonniere",risk.evaluate(b).get("status"));
 }
 @Test void inspectionHistory() {
  var service=new InspectionServiceImpl(db);
  var mission=service.create(obj("tree_ids",List.of("T2")));
  var result=service.confirm((String)mission.get("inspection_id"),obj("tree_id","T2","label","stresse","date","2025-01-01"));
  assertEquals("completed",result.get("status"));
  assertFalse(db.all("label").isEmpty());
 }
 @Test void rejectInvalidRisk() {
  assertThrows(IllegalArgumentException.class,()->new RiskServiceImpl(db).evaluate(obj("tree_id","T3","date","2025-01-01","indicators",obj("crown_loss",5))));
 }
}
