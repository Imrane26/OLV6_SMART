package ma.olv6;
import java.time.LocalDate;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
@RestControllerAdvice
class Errors {
 @ExceptionHandler({IllegalArgumentException.class, java.time.DateTimeException.class, NullPointerException.class, ClassCastException.class})
 ResponseEntity<?> invalid(Exception e) { return ResponseEntity.unprocessableEntity().body(Map.of("error",Objects.toString(e.getMessage(),"Entrée invalide"))); }
 @ExceptionHandler(RecordStore.Missing.class)
 ResponseEntity<?> missing() { return ResponseEntity.status(404).body(Map.of("error","Ressource introuvable")); }
 @ExceptionHandler(org.springframework.dao.OptimisticLockingFailureException.class)
 ResponseEntity<?> conflict() { return ResponseEntity.status(409).body(Map.of("error","Modification concurrente, veuillez reessayer")); }
 @ExceptionHandler(org.springframework.web.client.RestClientException.class)
 ResponseEntity<?> remote() { return ResponseEntity.status(503).body(Map.of("error","Worker IA indisponible")); }
}
@RestController
class Health {
 @Value("${service.kind}") String kind;
 @GetMapping("/health") Map<String,Object> health() { return Map.of("status","ok","service",kind); }
}
class Support {
 static String id() { return UUID.randomUUID().toString(); }
 static String str(Map<String,Object> b,String key) {
  Object v=b.get(key);
  if(!(v instanceof String s) || s.isBlank()) throw new IllegalArgumentException(key+" requis");
  return s;
 }
 static String date(Map<String,Object> b,String key) { return LocalDate.parse(str(b,key)).toString(); }
 static double num(Object v,String key) {
  if(!(v instanceof Number n) || !Double.isFinite(n.doubleValue())) throw new IllegalArgumentException(key+" invalide");
  return n.doubleValue();
 }
 @SuppressWarnings("unchecked")
 static Map<String,Object> map(Object v) {
  if(!(v instanceof Map)) throw new IllegalArgumentException("Objet requis");
  return (Map<String,Object>)v;
 }
 @SuppressWarnings("unchecked")
 static List<Object> list(Object v) {
  if(!(v instanceof List)) throw new IllegalArgumentException("Liste requise");
  return (List<Object>)v;
 }
 static Map<String,Object> obj(Object... kv) {
  Map<String,Object> m=new LinkedHashMap<>();
  for(int i=0;i<kv.length;i+=2) m.put((String)kv[i],kv[i+1]);
  return m;
 }
}
