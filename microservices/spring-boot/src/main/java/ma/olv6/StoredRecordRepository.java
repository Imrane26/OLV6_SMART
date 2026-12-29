package ma.olv6;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StoredRecordRepository extends JpaRepository<StoredRecord,RecordKey> {
 @Query("select r from StoredRecord r where r.key.kind = :kind order by r.key.id")
 List<StoredRecord> findByKind(@Param("kind") String kind);
}
