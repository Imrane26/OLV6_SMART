package ma.olv6;
import org.springframework.web.bind.annotation.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import java.util.Map;
@RestController
@ConditionalOnProperty(name="service.kind",havingValue="tracking")
class Trees {
 private final TreeService service;
 Trees(TreeService service) { this.service=service; }
 @GetMapping("/api/trees/{id}") Map<String,Object> get(@PathVariable String id) { return service.get(id); }
 @PostMapping("/api/trees/{id}/observations") Map<String,Object> add(@PathVariable String id,@RequestBody Map<String,Object> b) { return service.add(id,b); }
 @PostMapping("/api/tree-correspondences") Map<String,Object> associate(@RequestBody Map<String,Object> b) { return service.associate(b); }
}
