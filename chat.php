<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

error_reporting(E_ALL);
ini_set('display_errors', 0);

// Get input
$json = file_get_contents('php://input');
$data = json_decode($json, true);

if (!isset($data['message']) || empty(trim($data['message']))) {
    echo json_encode(['success' => false, 'error' => 'No message provided']);
    exit;
}

$message = trim($data['message']);
$subject = isset($data['subject']) ? $data['subject'] : 'general';
$history = isset($data['history']) ? $data['history'] : [];

// Build messages
$systemPrompt = getSystemPrompt($subject);
$messages = [['role' => 'system', 'content' => $systemPrompt]];

// Add recent history (last 10)
$recentHistory = array_slice($history, -10);
foreach ($recentHistory as $msg) {
    $messages[] = ['role' => $msg['role'], 'content' => $msg['content']];
}

$messages[] = ['role' => 'user', 'content' => $message];

// Call API
try {
    // ✅ YOUR NEW API KEY HERE
    $apiKey = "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";
    
    $response = callOpenRouterAPI($messages, $apiKey);
    
    if ($response['success']) {
        echo json_encode([
            'success' => true, 
            'response' => $response['content'], 
            'subject' => $subject
        ]);
    } else {
        // API failed, use fallback
        $fallback = generateFallbackResponse($message, $subject);
        echo json_encode([
            'success' => true, 
            'response' => $fallback, 
            'subject' => $subject, 
            'fallback' => true,
            'error' => $response['error'] ?? 'API error'
        ]);
    }
} catch (Exception $e) {
    // Exception, use fallback
    $fallback = generateFallbackResponse($message, $subject);
    echo json_encode([
        'success' => true, 
        'response' => $fallback, 
        'subject' => $subject, 
        'fallback' => true,
        'error' => $e->getMessage()
    ]);
}

function getSystemPrompt($subject) {
    $prompts = [
        'mathematics' => "You are Harry'sBot, a math tutor. Show all steps clearly. Use LaTeX formatting for equations.",
        'physics' => "You are Harry'sBot, a physics tutor. Use formulas and real-world examples.",
        'chemistry' => "You are Harry'sBot, a chemistry tutor. Use proper chemical notation.",
        'biology' => "You are Harry'sBot, a biology tutor. Explain biological processes clearly.",
        'history' => "You are Harry'sBot, a history tutor. Provide accurate historical facts and context.",
        'english' => "You are Harry'sBot, an English tutor. Help with grammar, writing, and literature.",
        'programming' => "You are Harry'sBot, a programming tutor. Provide clear code examples with explanations.",
        'general' => "You are Harry'sBot, a helpful AI study assistant. Help students learn and understand any subject clearly."
    ];
    
    return $prompts[$subject] ?? $prompts['general'];
}

function callOpenRouterAPI($messages, $apiKey) {
    $url = 'https://openrouter.ai/api/v1/chat/completions';
    
    $postData = [
        'model' => 'openai/gpt-3.5-turbo',
        'messages' => $messages,
        'temperature' => 0.7,
        'max_tokens' => 2000
    ];
    
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($postData));
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $apiKey,
        'HTTP-Referer: ' . ($_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_HOST'] ?? 'localhost'),
        'X-Title: HarrysBot'
    ]);
    curl_setopt($ch, CURLOPT_TIMEOUT, 30);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);
    
    // Debug logging (optional - check error logs)
    error_log("OpenRouter HTTP Code: " . $httpCode);
    error_log("OpenRouter Response: " . substr($response, 0, 500));
    
    if ($curlError) {
        return ['success' => false, 'error' => 'CURL Error: ' . $curlError];
    }
    
    if ($httpCode !== 200) {
        $errorData = json_decode($response, true);
        $errorMsg = $errorData['error']['message'] ?? 'HTTP ' . $httpCode;
        return ['success' => false, 'error' => $errorMsg];
    }
    
    $result = json_decode($response, true);
    if (isset($result['choices'][0]['message']['content'])) {
        return ['success' => true, 'content' => $result['choices'][0]['message']['content']];
    }
    
    return ['success' => false, 'error' => 'Invalid response format'];
}

function generateFallbackResponse($message, $subject) {
    $lowerMsg = strtolower($message);
    
    // Math solver
    if (preg_match('/(\d+)x\s*([+\-])\s*(\d+)\s*=\s*(\d+)/', $message, $matches)) {
        $a = $matches[1];
        $op = $matches[2];
        $b = $matches[3];
        $c = $matches[4];
        
        if ($op === '+') {
            $result = ($c - $b) / $a;
            return "**Solution:**\n\n{$a}x + {$b} = {$c}\n{$a}x = {$c} - {$b}\n{$a}x = " . ($c - $b) . "\n**x = {$result}**";
        } else {
            $result = ($c + $b) / $a;
            return "**Solution:**\n\n{$a}x - {$b} = {$c}\n{$a}x = {$c} + {$b}\n{$a}x = " . ($c + $b) . "\n**x = {$result}**";
        }
    }
    
    if (strpos($lowerMsg, 'photosynthesis') !== false) {
        return "**Photosynthesis**\n\n6CO₂ + 6H₂O + Light → C₆H₁₂O₆ + 6O₂\n\n• Converts light to chemical energy\n• Occurs in chloroplasts\n• Produces glucose and oxygen";
    }
    
    if (strpos($lowerMsg, 'newton') !== false && strpos($lowerMsg, 'law') !== false) {
        return "**Newton's Three Laws:**\n\n1. **Inertia** - Objects resist motion changes\n2. **F=ma** - Force equals mass times acceleration\n3. **Action-Reaction** - Equal and opposite forces";
    }
    
    if (strpos($lowerMsg, 'quadratic') !== false) {
        return "**Quadratic Formula:**\n\nx = (-b ± √(b²-4ac)) / 2a\n\nFor ax² + bx + c = 0";
    }
    
    return "I'm Harry'sBot (offline mode). The AI service is temporarily unavailable.\n\nI can still solve basic math like:\n• 2x + 5 = 15\n• Linear equations\n\nTry again in a moment!";
}
?>