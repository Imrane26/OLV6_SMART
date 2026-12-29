package ma.olv6;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.slf4j.MDC;
@Component
@ConditionalOnProperty(name="service.kind",havingValue="change")
class HttpWorkerClient implements WorkerClient {
 private final RestClient client;
 private final RestClient probe;
 HttpWorkerClient(RestClient.Builder builder,@Value("${worker.url}") String url,
                  @Value("${worker.connect-timeout-ms}") int connectTimeout,
                  @Value("${worker.read-timeout-ms}") int readTimeout) {
  var factory=new SimpleClientHttpRequestFactory();
  factory.setConnectTimeout(connectTimeout);
  factory.setReadTimeout(readTimeout);
  var probeFactory=new SimpleClientHttpRequestFactory();
  probeFactory.setConnectTimeout(Math.min(connectTimeout,2000));
  probeFactory.setReadTimeout(2000);
  probe=RestClient.builder().requestFactory(probeFactory).baseUrl(url).build();
  client=builder.requestFactory(factory).baseUrl(url).requestInterceptor((request,body,execution)->{
   String id=MDC.get(RequestIdFilter.KEY);
   if(id!=null) request.getHeaders().set(RequestIdFilter.HEADER,id);
   return execution.execute(request,body);
  }).build();
 }
 boolean ready() {
  var health=probe.get().uri("/health").retrieve().body(new ParameterizedTypeReference<Map<String,Object>>(){});
  return health!=null && "ok".equals(health.get("status"));
 }
 public Map<String,Object> analyze(Map<String,Object> body) {
  try {
   var result=client.post().uri("/analyze").body(body).retrieve().body(new ParameterizedTypeReference<Map<String,Object>>(){});
   if(result==null) throw new RestClientException("Réponse vide du worker");
   return result;
  } catch(HttpClientErrorException e) {
   if(e.getStatusCode().value()==422) throw new IllegalArgumentException("Données d'analyse invalides pour le worker",e);
   throw e;
  }
 }
}
