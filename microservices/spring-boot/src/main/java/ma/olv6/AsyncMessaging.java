package ma.olv6;

import com.fasterxml.jackson.core.type.TypeReference;
import java.io.IOException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.rabbit.connection.CorrelationData;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static ma.olv6.Support.*;

@Configuration
@EnableScheduling
@ConditionalOnProperty(name="service.kind",havingValue="change")
class AsyncQueues {
 static final String TASKS="olv6.change.tasks", RESULTS="olv6.change.results";
 @Bean Queue changeTasks() { return new Queue(TASKS,true); }
 @Bean Queue changeResults() { return new Queue(RESULTS,true); }
}

@Service
@ConditionalOnProperty(name="service.kind",havingValue="change")
class AsyncMessaging {
 private static final Logger log=LoggerFactory.getLogger(AsyncMessaging.class);
 private final RecordStore db;
 private final RabbitTemplate rabbit;
 private final ObjectMapper json;
 AsyncMessaging(RecordStore db,RabbitTemplate rabbit,ObjectMapper json) {
  this.db=db; this.rabbit=rabbit; this.json=json;
 }

 @Transactional
 public Map<String,Object> enqueue(Map<String,Object> body) {
  String from=date(body,"dateFrom"),to=date(body,"dateTo"),parcel=str(body,"parcelId");
  if(from.compareTo(to)>=0 || list(body.get("trees")).isEmpty())
   throw new IllegalArgumentException("Dates ou arbres invalides");
  String id=id(), rid=MDC.get(RequestIdFilter.KEY);
  var job=obj("job_id",id,"parcelId",parcel,"dateFrom",from,"dateTo",to,"status","queued");
  db.put("async-job",id,job);
  db.put("outbox",id,obj("job_id",id,"status","pending","request_id",rid==null?id:rid,"payload",body));
  return job;
 }

 public Map<String,Object> get(String id) { return db.get("async-job",id); }

 @Scheduled(fixedDelayString="${messaging.publish-delay-ms:3000}")
 public void publishPending() {
  for(var item:db.all("outbox")) {
   if(!"pending".equals(item.get("status"))) continue;
   String id=(String)item.get("job_id");
   try {
    var envelope=obj("job_id",id,"request_id",item.get("request_id"),"payload",item.get("payload"));
    var props=new MessageProperties();
    props.setContentType(MessageProperties.CONTENT_TYPE_JSON);
    props.setDeliveryMode(MessageDeliveryMode.PERSISTENT);
    var correlation=new CorrelationData(id);
    rabbit.send("",AsyncQueues.TASKS,new Message(json.writeValueAsBytes(envelope),props),correlation);
    var confirm=correlation.getFuture().get(5,TimeUnit.SECONDS);
    if(!confirm.isAck() || correlation.getReturned()!=null) throw new IllegalStateException("Publication refusée");
    db.put("outbox",id,obj("job_id",id,"status","sent"));
   } catch(Exception e) {
    if(e instanceof InterruptedException) Thread.currentThread().interrupt();
    log.warn("Publication différée jobId={} cause={}",id,e.getClass().getSimpleName());
    break;
   }
  }
 }

 @RabbitListener(queues=AsyncQueues.RESULTS)
 @Transactional
 public void receive(Message message) {
  try {
   var result=json.readValue(message.getBody(),new TypeReference<Map<String,Object>>(){});
   if(result==null) throw new IllegalArgumentException("Résultat vide");
   String id=str(result,"job_id"), status=str(result,"status");
   if(!status.equals("completed") && !status.equals("failed"))
    throw new IllegalArgumentException("Statut de résultat invalide");
   Map<String,Object> job=db.get("async-job",id);
   if("completed".equals(job.get("status")) || "failed".equals(job.get("status"))) return;
   job.put("status",status);
   if(status.equals("completed")) job.put("result",map(result.get("result")));
   else job.put("error","Analyse impossible dans le worker");
   db.put("async-job",id,job);
  } catch(IOException | IllegalArgumentException | RecordStore.Missing e) {
   throw new AmqpRejectAndDontRequeueException("Résultat invalide",e);
  }
 }
}
