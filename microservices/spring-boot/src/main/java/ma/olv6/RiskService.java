package ma.olv6;
import java.util.Map;
public interface RiskService {
 Map<String,Object> history(String id);
 Map<String,Object> evaluate(Map<String,Object> body);
}
