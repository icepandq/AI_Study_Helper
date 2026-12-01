<?php

namespace App\Http\Controllers;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;

class AiController extends Controller
{
    public function generate(Request $request): JsonResponse
    {
        $validator = Validator::make($request->only('prompt'), [
            'prompt' => ['required', 'string', 'max:2000'],
        ]);

        if ($validator->fails()) {
            return response()->json(['message' => $validator->errors()->first()], 422);
        }

        $key = config('services.gemini.key');
        $model = config('services.gemini.model');

        if (! is_string($key) || trim($key) === '' || ! is_string($model) || trim($model) === '') {
            return response()->json(['message' => 'The AI service is not configured.'], 503);
        }

        try {
            $response = Http::withHeaders(['x-goog-api-key' => $key])
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout(30)
                ->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent", [
                    'systemInstruction' => [
                        'parts' => [
                            ['text' => 'You are an IT311 study assistant. Explain IT concepts in plain language. Keep answers under 100 words.'],
                        ],
                    ],
                    'contents' => [
                        ['role' => 'user', 'parts' => [['text' => $validator->validated()['prompt']]]],
                    ],
                    'generationConfig' => ['maxOutputTokens' => 2048],
                ]);
        } catch (ConnectionException) {
            return response()->json(['message' => 'Could not reach the AI service. Try again.'], 503);
        }

        if ($response->status() === 429) {
            return response()->json(['message' => 'The AI service reached its rate limit. Try again later.'], 429);
        }

        if (! $response->successful()) {
            return response()->json(['message' => 'The AI service is unavailable. Try again later.'], 503);
        }

        $text = trim(collect($response->json('candidates.0.content.parts', []))
            ->reject(fn ($part) => data_get($part, 'thought', false))
            ->pluck('text')
            ->filter(fn ($part) => is_string($part))
            ->implode("\n"));

        if ($text === '') {
            return response()->json(['message' => 'The AI returned no text. Try another prompt.'], 502);
        }

        return response()->json(['text' => $text]);
    }
}