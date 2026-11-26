package soaproject.service;

import static org.junit.jupiter.api.Assertions.*;

import java.lang.reflect.Field;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;

class JwtServiceTest {

	private JwtService jwtService;
	private final String secret = "FreshCartLogisticsSuperSecretSigningKey2026!";

	@BeforeEach
	void setUp() throws Exception {
		jwtService = new JwtService();

		Field secretField = JwtService.class.getDeclaredField("secret");
		secretField.setAccessible(true);
		secretField.set(jwtService, secret);

		Field expField = JwtService.class.getDeclaredField("expirationMs");
		expField.setAccessible(true);
		expField.set(jwtService, 3600000L);
	}

	@Test
	@DisplayName("JWT: Generates valid token containing correct claims")
	void testGenerateAndValidateToken() {
		String token = jwtService.generateToken(42L, "alex@freshcart.com", "ADMIN");
		assertNotNull(token);
		assertFalse(token.isEmpty());

		Claims claims = jwtService.validateToken(token);
		assertEquals("alex@freshcart.com", claims.getSubject());
		assertEquals("alex@freshcart.com", claims.get("email"));
		assertEquals(42, ((Number) claims.get("userId")).longValue());
		assertEquals("ADMIN", claims.get("role"));
	}

	@Test
	@DisplayName("JWT: Validation fails for tampered or invalid token")
	void testValidateToken_Invalid() {
		assertThrows(JwtException.class, () -> {
			jwtService.validateToken("invalid.tampered.token");
		});
	}
}
