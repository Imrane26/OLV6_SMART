package ma.olv6;

import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@ConditionalOnProperty(name="service.kind", havingValue="tracking")
class TreeList {
 private final RecordStore store;
 TreeList(RecordStore store) { this.store=store; }
 @GetMapping("/api/trees") Map<String,Object> list() {
  return Map.of("trees",store.all("tree"));
 }
}

@RestController
@ConditionalOnProperty(name="service.kind", havingValue="inspection")
class InspectionList {
 private final RecordStore store;
 InspectionList(RecordStore store) { this.store=store; }
 @GetMapping("/api/inspections") Map<String,Object> list() {
  return Map.of("inspections",store.all("inspection"));
 }
}

@RestController
@ConditionalOnProperty(name="service.kind", havingValue="risk")
class RiskList {
 private final RecordStore store;
 RiskList(RecordStore store) { this.store=store; }
 @GetMapping("/api/risk-scores") Map<String,Object> list() {
  return Map.of("scores",store.all("risk"));
 }
}
