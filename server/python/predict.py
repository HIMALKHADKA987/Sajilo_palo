import sys
import json

def calculate_wait_time(data):
    """
    Calculates Predicted Wait Time using Exponentially Weighted Moving Average (EWMA)
    Formula: EWMA_t = alpha * actual_t + (1 - alpha) * EWMA_t-1
    """
    history = data.get('history', [])
    queue_count = data.get('queue_count', 0)
    staff_count = max(1, data.get('staff_count', 1))
    baseline = data.get('baseline', 10)
    alpha = data.get('alpha', 0.3)

    if not history:
        # Fallback to the per-person baseline if no history
        # The frontend will scale this by the queue count
        prediction = baseline 
        return {
            "prediction": round(prediction, 1),
            "model": "Baseline-Static",
            "confidence": "Low"
        }

    # Initialize EWMA with the first historical sample
    ewma = history[0]
    for actual in history[1:]:
        ewma = (alpha * actual) + (1 - alpha) * ewma

    # Final Calculation: (EWMA Speed * Queue Size) / Active Staff
    # We add 1 to queue_count because the prediction is for the NEW token being generated
    # but the current EWT endpoint usually asks for the "Next Person" in line
    # Final Calculation: Returns the SPEED per person
    speed_per_person = ewma
    total_wait = (speed_per_person * queue_count) / staff_count
    
    return {
        "prediction": round(speed_per_person, 1),
        "total_wait": round(total_wait, 1),
        "model": "EWMA-v2-Python",
        "confidence": "High" if len(history) > 10 else "Medium",
        "speed_per_person": round(speed_per_person, 2)
    }

if __name__ == "__main__":
    try:
        input_data = sys.stdin.read()
        if not input_data:
            print(json.dumps({"error": "No input data provided"}))
            sys.exit(1)
            
        data = json.loads(input_data)
        result = calculate_wait_time(data)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
