<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class ClientErrorApiTest extends TestCase
{
    public function test_client_error_is_accepted_and_logged(): void
    {
        Log::spy();

        $response = $this->postJson('/api/client-errors', [
            'message' => 'TypeError: Cannot read properties of undefined',
            'stack' => 'at LoginForm (LoginPage.js:1:1)',
            'source' => 'window',
            'path' => '/login',
            'url' => 'https://trendshift-clone-one.vercel.app/login',
        ]);

        $response->assertStatus(202)->assertJson(['received' => true]);

        Log::shouldHaveReceived('error')
            ->withArgs(fn (string $message, array $context): bool => $message === 'client.error'
                && $context['path'] === '/login'
                && $context['source'] === 'window')
            ->once();
    }

    public function test_client_error_requires_a_message(): void
    {
        $this->postJson('/api/client-errors', ['stack' => 'no message'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('message');
    }

    public function test_client_error_rejects_oversized_message(): void
    {
        $this->postJson('/api/client-errors', ['message' => str_repeat('x', 2001)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('message');
    }
}
