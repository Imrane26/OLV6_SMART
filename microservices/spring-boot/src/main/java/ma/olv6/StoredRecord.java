package ma.olv6;
import jakarta.persistence.*;

@Entity
@Table(name="records")
public class StoredRecord {
 @EmbeddedId
 private RecordKey key;
 @Lob
 @Column(name="payload", nullable=false)
 private String payload;
 @Version
 @Column(name="lock_version", nullable=false)
 private Long version;
 protected StoredRecord() {}
 public StoredRecord(RecordKey key,String payload) { this.key=key; this.payload=payload; }
 public RecordKey getKey() { return key; }
 public String getPayload() { return payload; }
 public Long getVersion() { return version; }
 public void setPayload(String payload) { this.payload=payload; }
}
