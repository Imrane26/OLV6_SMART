package ma.olv6;
import org.springframework.web.bind.annotation.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import java.util.Map;
@RestController
@ConditionalOnProperty(name="service.kind",havingValue="change")
class Changes {
 private final ChangeService service;
 Changes(ChangeService service) { this.service=service; }
 @PostMapping("/api/tree-changes/jobs") Map<String,Object> analyze(@RequestBody Map<String,Object> b) { return service.analyze(b); }
 @GetMapping("/api/tree-changes/jobs") Map<String,Object> list() { return Map.of("jobs",service.list()); }
 @GetMapping("/api/tree-changes/jobs/{id}") Map<String,Object> get(@PathVariable String id) { return service.get(id); }
}
