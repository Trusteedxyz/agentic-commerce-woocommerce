<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../includes/class-token-verifier.php';

/** array_is_list() no existe en PHP < 8.1 / WP < 6.5: el plugin usa su propia comprobación. */
final class TokenVerifierIsListTest extends TestCase
{
    public function test_is_list(): void
    {
        self::assertTrue(Trusteed_Token_Verifier::is_list([]));
        self::assertTrue(Trusteed_Token_Verifier::is_list(['a', 'b']));
        self::assertFalse(Trusteed_Token_Verifier::is_list(['a' => 1]));
        self::assertFalse(Trusteed_Token_Verifier::is_list([1 => 'a']));
        self::assertFalse(Trusteed_Token_Verifier::is_list([1 => 'a', 0 => 'b']));
    }

    public function test_resolver_accepts_both_shapes(): void
    {
        $jwk = ['kty' => 'OKP', 'crv' => 'Ed25519', 'x' => 'abc'];
        self::assertNotNull(Trusteed_Token_Verifier::resolve_agent_did_public_key([['did' => 'did:web:a', 'publicKeyJwk' => $jwk]], 'did:web:a'));
        self::assertNotNull(Trusteed_Token_Verifier::resolve_agent_did_public_key(['did:web:a' => $jwk], 'did:web:a'));
        self::assertNull(Trusteed_Token_Verifier::resolve_agent_did_public_key(['did:web:a' => $jwk], 'did:web:b'));
    }

    public function test_source_does_not_call_array_is_list(): void
    {
        $code = '';
        foreach (token_get_all((string) file_get_contents(__DIR__ . '/../../includes/class-token-verifier.php')) as $tok) {
            if (is_array($tok) && T_STRING === $tok[0]) {
                $code .= $tok[1] . ' ';
            }
        }
        self::assertStringNotContainsString('array_is_list', $code);
    }
}
