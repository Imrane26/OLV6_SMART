package ma.olv6;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.slf4j.MDC;
import static org.junit.jupiter.api.Assertions.*;

class WorkerClientTests {
 private HttpServer server;
 private HttpWorkerClient client;
 private volatile int status;
 private volatile String response;
 private volatile String requestId;

 @BeforeEach void start() throws Exception {
  server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
  server.createContext("/analyze", exchange->{
   requestId=exchange.getRequestHeaders().getFirst("X-Request-ID");
   exchange.getRequestBody().readAllBytes();
   byte[] bytes=response.getBytes(StandardCharsets.UTF_8);
   exchange.getResponseHeaders().set("Content-Type","application/json");
   exchange.sendResponseHeaders(status,bytes.length);
   try(var out=exchange.getResponseBody()) { out.write(bytes); }
  });
  server.start();
  client=new HttpWorkerClient(RestClient.builder(),"http://127.0.0.1:"+server.getAddress().getPort(),2000,2000);
 }
 @AfterEach void stop() { if(server!=null) server.stop(0); }
 @Test void returnsWorkerResponse() {
  status=200; response="{\"trees\":[]}";
  assertTrue(client.analyze(Map.of()).containsKey("trees"));
 }
 @Test void invalidInputIsReportedAsInvalid() {
  status=422; response="{\"detail\":\"invalid\"}";
  assertThrows(IllegalArgumentException.class,()->client.analyze(Map.of()));
 }
 @Test void unavailableWorkerRemainsRemoteFailure() {
  status=503; response="{}";
  assertThrows(RestClientException.class,()->client.analyze(Map.of()));
 }
 @Test void forwardsRequestId() {
  status=200; response="{}";
  MDC.put("requestId","test-123");
  try {
   client.analyze(Map.of());
   assertEquals("test-123",requestId);
  } finally { MDC.remove("requestId"); }
 }
}
