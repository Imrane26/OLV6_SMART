package ma.olv6;

import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@ConditionalOnProperty(name="service.kind",havingValue="auth")
class AuthController {
 private final AuthService auth;
 private final FarmDataService farm;
 AuthController(AuthService auth,FarmDataService farm) { this.auth=auth; this.farm=farm; }
 private ResponseEntity<?> denied() {
  return ResponseEntity.status(401).body(Map.of("error","Authentification requise ou identifiants invalides"));
 }
 @GetMapping("/jwks") Map<String,Object> jwks() { return auth.jwks(); }
 @PostMapping("/login") ResponseEntity<?> login(@RequestBody Map<String,Object> body) throws Exception {
  Object u=body.get("username"), p=body.get("password");
  if(!(u instanceof String user) || !(p instanceof String password)) return denied();
  var result=auth.login(user,password);
  return result==null ? denied() : ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result);
 }
 @GetMapping("/users") ResponseEntity<?> users(@RequestHeader(value="Authorization",required=false) String token) {
  var claims=auth.claims(token);
  if(claims.isEmpty()) return denied();
  if(!"ADMIN".equals(claims.get("role"))) return ResponseEntity.status(403).body(Map.of("error","Rôle administrateur requis"));
  return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Map.of("users",auth.users()));
 }
 @PostMapping("/users") ResponseEntity<?> create(@RequestHeader(value="Authorization",required=false) String token,
       @RequestBody Map<String,Object> body) {
  var claims=auth.claims(token);
  if(claims.isEmpty()) return denied();
  if(!"ADMIN".equals(claims.get("role"))) return ResponseEntity.status(403).body(Map.of("error","Rôle administrateur requis"));
  String user=Support.str(body,"username"), password=Support.str(body,"password"), role=Support.str(body,"role");
  try { auth.createUser(user,password,role,AuthService.validateParcels(body.getOrDefault("parcels",java.util.List.of()))); }
  catch(DuplicateKeyException e) { return ResponseEntity.status(409).body(Map.of("error","Identifiant déjà utilisé")); }
  return ResponseEntity.status(201).body(Map.of("username",user,"role",role));
 }
 @PostMapping("/users/{username}/parcels") ResponseEntity<?> assign(
       @RequestHeader(value="Authorization",required=false) String token,@PathVariable String username,
       @RequestBody Map<String,Object> body) {
  var claims=auth.claims(token);
  if(claims.isEmpty()) return denied();
  if(!"ADMIN".equals(claims.get("role"))) return ResponseEntity.status(403).body(Map.of("error","Rôle administrateur requis"));
  var parcels=AuthService.validateParcels(body.get("parcels"));
  auth.setParcels(username,parcels);
  return ResponseEntity.ok(Map.of("username",username,"parcels",parcels));
 }
 @GetMapping("/farm-data") ResponseEntity<?> farmData(@RequestHeader(value="Authorization",required=false) String token) {
  var claims=auth.claims(token);
  if(claims.isEmpty()) return denied();
  if(!"AGRICULTEUR".equals(claims.get("role"))) return ResponseEntity.status(403).body(Map.of("error","Rôle agriculteur requis"));
  try {
   return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(farm.read(token,auth.parcels((String)claims.get("sub"))));
  } catch(org.springframework.web.client.RestClientException e) {
   return ResponseEntity.status(503).body(Map.of("error","Données temporairement indisponibles"));
  }
 }
}
