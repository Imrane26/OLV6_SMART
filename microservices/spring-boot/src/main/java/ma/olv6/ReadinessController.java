package ma.olv6;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClientException;

@RestController
class ReadinessController {
 private final JdbcTemplate jdbc;
 private final ObjectProvider<HttpWorkerClient> worker;
 private final String kind;
 ReadinessController(JdbcTemplate jdbc,ObjectProvider<HttpWorkerClient> worker,@Value("${service.kind}") String kind) {
  this.jdbc=jdbc; this.worker=worker; this.kind=kind;
 }
 @GetMapping("/ready") ResponseEntity<Map<String,Object>> ready() {
  Map<String,String> checks=new LinkedHashMap<>();
  try {
   checks.put("database",Integer.valueOf(1).equals(jdbc.queryForObject("SELECT 1",Integer.class))?"ok":"unavailable");
  } catch(DataAccessException e) { checks.put("database","unavailable"); }
  if("change".equals(kind)) {
   try {
    var client=worker.getIfAvailable();
    checks.put("worker",client!=null && client.ready()?"ok":"unavailable");
   } catch(RestClientException e) { checks.put("worker","unavailable"); }
  }
  boolean ok=checks.values().stream().allMatch("ok"::equals);
  Map<String,Object> body=Map.of("status",ok?"ready":"not_ready","service",kind,"checks",checks);
  return ResponseEntity.status(ok?200:503).body(body);
 }
}
