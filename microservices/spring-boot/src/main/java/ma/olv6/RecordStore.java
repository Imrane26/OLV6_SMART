package ma.olv6;
import java.util.*;
public interface RecordStore {
 Map<String,Object> get(String kind,String id);
 List<Map<String,Object>> all(String kind);
 void put(String kind,String id,Map<String,Object> value);
 class Missing extends RuntimeException {}
}
