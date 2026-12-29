package ma.olv6;

import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@ConditionalOnProperty(name="service.kind",havingValue="change")
class AsyncChanges {
 private final AsyncMessaging jobs;
 AsyncChanges(AsyncMessaging jobs) { this.jobs=jobs; }
 @PostMapping("/api/tree-changes/async-jobs")
 ResponseEntity<Map<String,Object>> enqueue(@RequestBody Map<String,Object> body) {
  var job=jobs.enqueue(body);
  var location=ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(job.get("job_id")).toUri();
  return ResponseEntity.accepted().location(location).body(job);
 }
 @GetMapping("/api/tree-changes/async-jobs/{id}")
 Map<String,Object> get(@PathVariable String id) { return jobs.get(id); }
}
