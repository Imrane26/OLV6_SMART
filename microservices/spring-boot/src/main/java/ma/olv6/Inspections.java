package ma.olv6;
import org.springframework.web.bind.annotation.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import java.util.Map;
@RestController
@ConditionalOnProperty(name="service.kind",havingValue="inspection")
class Inspections {
 private final InspectionService service;
 Inspections(InspectionService service) { this.service=service; }
 @PostMapping("/api/inspections") Map<String,Object> create(@RequestBody Map<String,Object> b) { return service.create(b); }
 @GetMapping("/api/inspections/{id}") Map<String,Object> get(@PathVariable String id) { return service.get(id); }
 @GetMapping("/api/inspection-labels") Map<String,Object> labels() { return service.labels(); }
 @PostMapping("/api/inspections/{id}/confirm") Map<String,Object> confirm(@PathVariable String id,@RequestBody Map<String,Object> b) { return service.confirm(id,b); }
}
