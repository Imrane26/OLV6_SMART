package ma.olv6;
import org.springframework.web.bind.annotation.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import java.util.Map;
@RestController
@ConditionalOnProperty(name="service.kind",havingValue="risk")
class Risk {
 private final RiskService service;
 Risk(RiskService service) { this.service=service; }
 @GetMapping("/api/trees/{id}/health-history") Map<String,Object> history(@PathVariable String id) { return service.history(id); }
 @PostMapping("/api/risk-scores") Map<String,Object> evaluate(@RequestBody Map<String,Object> b) { return service.evaluate(b); }
}
