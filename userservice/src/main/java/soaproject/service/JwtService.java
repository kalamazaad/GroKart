package soaproject.service;

import java.util.Date;
import java.util.HashMap;
import java.util.Map;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

/**
 * Issues the HS256 JWTs every other FreshCart microservice trusts. The
 * signing key (jwt.secret) MUST be identical across all services.
 * Tokens carry userId (numeric) in addition to email/role so downstream
 * services (Order Service in particular) can attribute actions to the
 * caller without trusting a client-supplied id.
 */
@Service
public class JwtService {

	@Value("${jwt.secret}")
	private String secret;

	@Value("${jwt.expiration-ms:86400000}")
	private long expirationMs;

	private SecretKey key() {
		return Keys.hmacShaKeyFor(secret.getBytes());
	}

	public String generateToken(Long userId, String email, String role) {
		Map<String, Object> claims = new HashMap<>();
		claims.put("userId", userId);
		claims.put("email", email);
		claims.put("role", role);

		return Jwts.builder()
				.claims(claims)
				.subject(email)
				.issuedAt(new Date())
				.expiration(new Date(System.currentTimeMillis() + expirationMs))
				.signWith(key())
				.compact();
	}

	public Claims validateToken(String token) {
		return Jwts.parser()
				.verifyWith(key())
				.build()
				.parseSignedClaims(token)
				.getPayload();
	}
}
