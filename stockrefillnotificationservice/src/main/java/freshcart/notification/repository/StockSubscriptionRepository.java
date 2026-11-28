package freshcart.notification.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import freshcart.notification.model.StockSubscription;

@Repository
public interface StockSubscriptionRepository extends JpaRepository<StockSubscription, Long> {

	List<StockSubscription> findByProductIdAndStatus(Long productId, String status);

	List<StockSubscription> findByUserId(Long userId);

	boolean existsByProductIdAndUserIdAndStatus(Long productId, Long userId, String status);
}
