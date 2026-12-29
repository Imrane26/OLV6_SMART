package ma.olv6;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;

@Embeddable
public class RecordKey implements Serializable {
 @Column(name="kind", length=64, nullable=false)
 private String kind;
 @Column(name="id", length=200, nullable=false)
 private String id;
 protected RecordKey() {}
 public RecordKey(String kind,String id) { this.kind=kind; this.id=id; }
 public String getKind() { return kind; }
 public String getId() { return id; }
 @Override public boolean equals(Object other) {
  return other instanceof RecordKey k && Objects.equals(kind,k.kind) && Objects.equals(id,k.id);
 }
 @Override public int hashCode() { return Objects.hash(kind,id); }
}
