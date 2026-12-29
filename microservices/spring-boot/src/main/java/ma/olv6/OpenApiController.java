package ma.olv6;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Set;

@RestController
public class OpenApiController {
 private final String kind;
 public OpenApiController(@Value("${service.kind}") String kind) { this.kind=kind; }
 @GetMapping(value="/v3/api-docs",produces=MediaType.APPLICATION_JSON_VALUE)
 public ResponseEntity<Resource> document() {
  if(!Set.of("tracking","change","risk","inspection").contains(kind)) return ResponseEntity.notFound().build();
  return ResponseEntity.ok(new ClassPathResource("openapi/"+kind+".json"));
 }
 @GetMapping("/swagger-ui.html")
 public ResponseEntity<Void> swagger() { return ResponseEntity.status(302).location(java.net.URI.create("/swagger-ui/index.html")).build(); }
}
