package freshcart.notification.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import freshcart.notification.model.StockNotification;

@Repository
public interface StockNotificationRepository extends JpaRepository<StockNotification, Long> {

	List<StockNotification> findByStatus(String status);

	List<StockNotification> findByProductIdAndStatus(Long productId, String status);

	List<StockNotification> findAllByOrderByCreatedAtDesc();

	Optional<StockNotification> findTopByProductIdAndStatusInOrderByCreatedAtDesc(Long productId, List<String> statuses);
}
