package ma.olv6;

import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class FarmDataTests {
 @Test void onlyAssignedParcelsAndTheirTreesAreReturned() {
  var tracking=Map.<String,Object>of("trees",List.of(
    Map.of("tree_id","T1","observations",List.of(Map.of("parcelId","P1"),Map.of("parcelId","P2"))),
    Map.of("tree_id","T2","observations",List.of(Map.of("parcelId","P2")))));
  var risk=Map.<String,Object>of("scores",List.of(Map.of("tree_id","T1"),Map.of("tree_id","T2")));
  var inspections=Map.<String,Object>of("inspections",List.of(
    Map.of("inspection_id","I1","tree_ids",List.of("T1"),"confirmations",List.of()),
    Map.of("inspection_id","I2","tree_ids",List.of("T1","T2"),"confirmations",List.of())));
  var changes=Map.<String,Object>of("jobs",List.of(
    Map.of("parcelId","P1","result",Map.of("trees",List.of(Map.of("tree_id","T1"),Map.of("tree_id","T2")))),
    Map.of("parcelId","P2","result",Map.of("trees",List.of(Map.of("tree_id","T2"))))));
  var view=FarmDataService.scope(List.of("P1"),tracking,risk,inspections,changes);
  assertEquals(List.of(Map.of("tree_id","T1","observations",List.of(Map.of("parcelId","P1")))),view.get("trees"));
  assertEquals(1,((List<?>)view.get("scores")).size());
  assertEquals(1,((List<?>)view.get("inspections")).size());
  var job=Support.map(((List<?>)view.get("jobs")).get(0));
  assertEquals(List.of(Map.of("tree_id","T1")),Support.map(job.get("result")).get("trees"));
  var empty=FarmDataService.scope(List.of(),tracking,risk,inspections,changes);
  for(String key:List.of("trees","scores","inspections","jobs")) assertEquals(List.of(),empty.get(key));
 }
}
