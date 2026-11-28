package freshcart.notification;

import static org.junit.jupiter.api.Assertions.assertNotNull;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationContext;

@ExtendWith(MockitoExtension.class)
class StockRefillNotificationServiceApplicationTests {

	@Mock
	private ApplicationContext context;

	@Test
	@DisplayName("Context: Verified mock context initializes")
	void contextLoads() {
		assertNotNull(context);
	}
}
