package ma.olv6;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigInteger;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.*;
import java.security.interfaces.*;
import java.security.spec.*;
import java.time.Instant;
import java.util.*;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@ConditionalOnProperty(name="service.kind", havingValue="auth")
class AuthService {
 static final String ISSUER="olv6-auth", AUDIENCE="olv6-api";
 private static final Base64.Encoder B64=Base64.getUrlEncoder().withoutPadding();
 private final JdbcTemplate db;
 private final ObjectMapper json;
 private final BCryptPasswordEncoder passwords=new BCryptPasswordEncoder(12);
 private final Map<String,Attempts> attempts=new HashMap<>();
 private final String keyFile, bootstrapUser, bootstrapPassword;
 private PrivateKey privateKey;
 private RSAPublicKey publicKey;
 private String kid, dummyHash;
 private record Attempts(long start, int count) {}

 AuthService(JdbcTemplate db,ObjectMapper json,
     @Value("${auth.key-file:/data/jwt-private.pk8}") String keyFile,
     @Value("${auth.bootstrap-user:admin}") String bootstrapUser,
     @Value("${auth.bootstrap-password:}") String bootstrapPassword) {
  this.db=db; this.json=json; this.keyFile=keyFile;
  this.bootstrapUser=bootstrapUser; this.bootstrapPassword=bootstrapPassword;
 }

 @PostConstruct void init() throws Exception {
  Path path=Path.of(keyFile).toAbsolutePath();
  Files.createDirectories(path.getParent());
  if(!Files.exists(path)) {
   var generator=KeyPairGenerator.getInstance("RSA"); generator.initialize(2048);
   byte[] encoded=generator.generateKeyPair().getPrivate().getEncoded();
   try {
    if(FileSystems.getDefault().supportedFileAttributeViews().contains("posix"))
     Files.createFile(path,PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rw-------")));
    else Files.createFile(path);
    Files.write(path,encoded,StandardOpenOption.WRITE);
   } finally { Arrays.fill(encoded,(byte)0); }
  }
  var factory=KeyFactory.getInstance("RSA");
  privateKey=factory.generatePrivate(new PKCS8EncodedKeySpec(Files.readAllBytes(path)));
  var rsa=(RSAPrivateCrtKey)privateKey;
  publicKey=(RSAPublicKey)factory.generatePublic(new RSAPublicKeySpec(rsa.getModulus(),rsa.getPublicExponent()));
  kid=B64.encodeToString(MessageDigest.getInstance("SHA-256").digest(publicKey.getEncoded()));
  dummyHash=passwords.encode(UUID.randomUUID().toString());
  db.execute("CREATE TABLE IF NOT EXISTS auth_users (username VARCHAR(100) PRIMARY KEY, password_hash VARCHAR(100) NOT NULL, role_name VARCHAR(20) NOT NULL)");
  db.execute("CREATE TABLE IF NOT EXISTS auth_user_parcels (username VARCHAR(100) NOT NULL REFERENCES auth_users(username), parcel_id VARCHAR(100) NOT NULL, PRIMARY KEY(username,parcel_id))");
  if(db.queryForObject("SELECT COUNT(*) FROM auth_users",Integer.class)==0) {
   if(bootstrapPassword.isBlank())
    throw new IllegalStateException("Configurer AUTH_BOOTSTRAP_PASSWORD pour initialiser le premier administrateur");
   validateUser(bootstrapUser,bootstrapPassword,"ADMIN");
   db.update("INSERT INTO auth_users(username,password_hash,role_name) VALUES(?,?,?)",
      bootstrapUser,passwords.encode(bootstrapPassword),"ADMIN");
  }
 }

 private void validateUser(String user,String password,String role) {
  if(user==null || !user.matches("[a-zA-Z0-9_.-]{3,100}") ||
     password==null || password.length()<12 || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72 ||
     role==null || !Set.of("ADMIN","AGRONOME","AGRICULTEUR").contains(role))
   throw new IllegalArgumentException("Identifiant, mot de passe (12 caractères minimum, 72 octets maximum) ou rôle invalide");
 }
 private String encode(Object value) throws Exception { return B64.encodeToString(json.writeValueAsBytes(value)); }
 private String sign(String user,String role) throws Exception {
  long now=Instant.now().getEpochSecond();
  String content=encode(Map.of("alg","RS256","typ","JWT","kid",kid))+"."+
    encode(Map.of("iss",ISSUER,"aud",AUDIENCE,"sub",user,"role",role,"iat",now,"exp",now+1800));
  var sig=Signature.getInstance("SHA256withRSA"); sig.initSign(privateKey);
  sig.update(content.getBytes(java.nio.charset.StandardCharsets.US_ASCII));
  return content+"."+B64.encodeToString(sig.sign());
 }
 private String unsigned(BigInteger n) {
  byte[] bytes=n.toByteArray();
  return B64.encodeToString(bytes[0]==0 ? Arrays.copyOfRange(bytes,1,bytes.length) : bytes);
 }
 Map<String,Object> jwks() {
  return Map.of("keys",List.of(Map.of("kty","RSA","use","sig","alg","RS256","kid",kid,
    "n",unsigned(publicKey.getModulus()),"e",unsigned(publicKey.getPublicExponent()))));
 }
 synchronized Map<String,Object> login(String user,String password) throws Exception {
  if(user==null || password==null || user.length()>100 || password.length()>100) return null;
  long now=Instant.now().getEpochSecond();
  attempts.entrySet().removeIf(e->now-e.getValue().start()>=60);
  Attempts a=attempts.get(user);
  if((a!=null && a.count()>=5) || (a==null && attempts.size()>=10000)) return null;
  attempts.put(user,new Attempts(a==null?now:a.start(),a==null?1:a.count()+1));
  var rows=db.query("SELECT password_hash,role_name FROM auth_users WHERE username=?",
      (rs,i)->new String[]{rs.getString(1),rs.getString(2)},user);
  String hash=rows.isEmpty()?dummyHash:rows.get(0)[0];
  boolean valid=password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length<=72 && passwords.matches(password,hash);
  if(!valid || rows.isEmpty()) return null;
  attempts.remove(user);
  String role=rows.get(0)[1];
  return Map.of("access_token",sign(user,role),"token_type","Bearer","expires_in",1800,"username",user,"role",role);
 }
 Map<String,Object> claims(String authorization) {
  try {
   if(authorization==null || !authorization.startsWith("Bearer ")) return Map.of();
   String[] parts=authorization.substring(7).split("\\.");
   if(parts.length!=3) return Map.of();
   var decoder=Base64.getUrlDecoder();
   var type=new TypeReference<Map<String,Object>>(){};
   Map<String,Object> header=json.readValue(decoder.decode(parts[0]),type);
   if(!"RS256".equals(header.get("alg")) || !kid.equals(header.get("kid"))) return Map.of();
   var sig=Signature.getInstance("SHA256withRSA"); sig.initVerify(publicKey);
   sig.update((parts[0]+"."+parts[1]).getBytes(java.nio.charset.StandardCharsets.US_ASCII));
   if(!sig.verify(decoder.decode(parts[2]))) return Map.of();
   Map<String,Object> claims=json.readValue(decoder.decode(parts[1]),type);
   Object aud=claims.get("aud"), exp=claims.get("exp");
   if(!ISSUER.equals(claims.get("iss")) || !(AUDIENCE.equals(aud) || aud instanceof List<?> l && l.contains(AUDIENCE))
      || !(exp instanceof Number n) || n.longValue()<=Instant.now().getEpochSecond()) return Map.of();
   return claims;
  } catch(Exception e) { return Map.of(); }
 }
 void createUser(String user,String password,String role) {
  validateUser(user,password,role);
  db.update("INSERT INTO auth_users(username,password_hash,role_name) VALUES(?,?,?)",user,passwords.encode(password),role);
 }
 static List<String> validateParcels(Object value) {
  if(!(value instanceof List<?> items) || items.size()>500)
   throw new IllegalArgumentException("Liste de parcelles invalide");
  var result=new LinkedHashSet<String>();
  for(Object item:items) {
   if(!(item instanceof String id) || !id.matches("[a-zA-Z0-9_.-]{1,100}"))
    throw new IllegalArgumentException("Identifiant de parcelle invalide");
   result.add(id);
  }
  return List.copyOf(result);
 }
 @Transactional
 void createUser(String user,String password,String role,List<String> parcels) {
  if(!"AGRICULTEUR".equals(role) && !parcels.isEmpty())
   throw new IllegalArgumentException("Les parcelles sont affectées aux agriculteurs");
  createUser(user,password,role);
  for(String parcel:parcels) db.update("INSERT INTO auth_user_parcels VALUES(?,?)",user,parcel);
 }
 List<String> parcels(String user) {
  return db.queryForList("SELECT parcel_id FROM auth_user_parcels WHERE username=? ORDER BY parcel_id",String.class,user);
 }
 @Transactional
 void setParcels(String user,List<String> parcels) {
  var roles=db.queryForList("SELECT role_name FROM auth_users WHERE username=?",String.class,user);
  if(roles.isEmpty() || !"AGRICULTEUR".equals(roles.get(0)))
   throw new IllegalArgumentException("Compte agriculteur introuvable");
  db.update("DELETE FROM auth_user_parcels WHERE username=?",user);
  for(String parcel:parcels) db.update("INSERT INTO auth_user_parcels VALUES(?,?)",user,parcel);
 }
 List<Map<String,Object>> users() {
  return db.query("SELECT username,role_name FROM auth_users ORDER BY username",
    (rs,i)->Map.of("username",rs.getString(1),"role",rs.getString(2),"parcels",parcels(rs.getString(1))));
 }
}
