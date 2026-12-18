"""Run the real Sentinel-AI React build in Edge with a mocked API (example data),
and capture each page/state as a 2x screenshot plus element boxes (shots/boxes.json)."""
import functools, http.server, json, os, threading, datetime as dt
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, 'app')
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
NOW = dt.datetime.utcnow()
iso = lambda d: d.strftime('%Y-%m-%dT%H:%M:%S')

class SPA(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=APP, **k)
    def log_message(self, *a): pass
    def send_head(self):
        if not os.path.exists(os.path.join(APP, self.path.split('?')[0].lstrip('/'))):
            self.path = '/index.html'
        return super().send_head()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), SPA)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_address[1]}'

# ---------------------------------------------------------- example data
FEATURES = ['trip_distance', 'pickup_hour', 'pickup_day_of_week', 'pickup_month', 'is_weekend', 'is_rush_hour',
            'PULocationID', 'DOLocationID', 'payment_type', 'VendorID', 'RatecodeID']
MODEL = {'model_type': 'LGBMRegressor', 'target': 'trip_duration', 'features': FEATURES,
         'metrics': {'rmse': 336.21, 'mae': 203.4, 'r2': 0.862}, 'trained_on': 'reference period',
         'model_version': '2', 'loaded_at': iso(NOW - dt.timedelta(hours=3))}
OVERALL = [0.08, 0.11, 0.09, 0.14, 0.18, 0.22, 0.27, 0.31, 0.29, 0.41, 0.48, 0.56, 0.68, 0.775]
MONTHS = ['2025-05', '2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12',
          '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06']
NAMES = {'01': 'January', '02': 'February', '03': 'March', '04': 'April', '05': 'May', '06': 'June', '07': 'July',
         '08': 'August', '09': 'September', '10': 'October', '11': 'November', '12': 'December'}
DRIFTED = ['pickup_month', 'trip_distance', 'DOLocationID', 'PULocationID', 'pickup_hour']
def action(s): return 'WAIT' if s < .25 else 'MONITOR' if s < .5 else 'ALERT' if s < .75 else 'RETRAIN'
RUNS = []
for i, (s, m) in enumerate(zip(OVERALL, MONTHS)):
    rid = i + 1
    st, sh, pr = (0.82, 0.71, 0.78) if rid == 14 else (round(s * 1.06, 2), round(s * 0.92, 2), round(s * 0.99, 2))
    y, mo = m.split('-')
    n = 0 if s < .25 else 1 if s < .3 else 2 if s < .45 else 3 if s < .6 else 4 if s < .7 else 5
    RUNS.append({'id': rid, 'run_time': iso(NOW - dt.timedelta(days=(14 - rid) * 9 + 1, hours=rid)),
                 'statistical_score': st, 'shap_score': sh, 'prediction_score': pr, 'overall_score': s,
                 'action': action(s), 'drifted_features': ', '.join(DRIFTED[:n]),
                 'report_path': f'upload:yellow_tripdata_{m}.parquet ({NAMES[mo]} {y})'})
RUNS.reverse()
PSI = {'pickup_month': .412, 'trip_distance': .236, 'DOLocationID': .188, 'PULocationID': .171, 'pickup_hour': .12,
       'payment_type': .094, 'is_rush_hour': .07, 'pickup_day_of_week': .05, 'RatecodeID': .031,
       'is_weekend': .012, 'VendorID': .004}
FSCORES = [{'id': i + 1, 'run_date': RUNS[0]['run_time'], 'feature_name': f, 'psi_score': p, 'is_drifted': p >= .1}
           for i, (f, p) in enumerate(PSI.items())]
EVENTS = [
    {'id': 2, 'triggered_at': iso(NOW - dt.timedelta(days=1, hours=-1)), 'triggered_reason': 'Drift score 0.775 (RETRAIN)',
     'new_model_rmse': 329.87, 'champion_rmse': 336.21, 'promoted': False, 'mlflow_run_id': '7c1e04b9a2d84f6e9b0c',
     'status': 'rejected', 'error_message': None},
    {'id': 1, 'triggered_at': iso(NOW - dt.timedelta(days=96)), 'triggered_reason': 'Drift score 0.31 (manual)',
     'new_model_rmse': 336.21, 'champion_rmse': 344.90, 'promoted': True, 'mlflow_run_id': '3fa98c21d0e7465b8a11',
     'status': 'promoted', 'error_message': None},
]
import random; random.seed(4)
LOGS = []
for i in range(25):
    d = round(random.uniform(0.6, 9.5), 1); h = random.choice([7, 8, 9, 12, 14, 17, 18, 19, 22])
    sec = 160 + d * 230 + (180 if h in (8, 9, 17, 18) else 0) + random.uniform(-60, 60)
    LOGS.append({'id': 25 - i, 'predicted_at': iso(NOW - dt.timedelta(minutes=7 * i + 3)), 'trip_distance': d,
                 'pickup_hour': h, 'pulocationid': random.choice([230, 161, 162, 186, 234, 79, 48, 237, 236, 132, 138]),
                 'dolocationid': random.choice([230, 161, 162, 186, 234, 79, 48, 237, 236, 132]),
                 'prediction_seconds': sec, 'prediction_minutes': sec / 60, 'model_version': '2',
                 'latency_ms': round(random.uniform(7, 19), 1)})
PREDICT = {'prediction_seconds': 1164.2, 'prediction_minutes': 19.4, 'model_version': '2', 'latency_ms': 12.3,
           'timestamp': iso(NOW)}
RUN_RESULT = {'status': 'completed', 'run_id': 14, 'file_name': 'yellow_tripdata_2026-06.parquet', 'label': 'June 2026',
              'rows_uploaded': 3412857, 'rows_processed': 3198441,
              'reference': {'path': 'reference.parquet', 'rows': 9284113},
              'statistical_score': 0.82, 'shap_score': 0.71, 'prediction_score': 0.78, 'overall_score': 0.775,
              'action': 'RETRAIN', 'drifted_features': DRIFTED, 'indexed_for_assistant': True, 'retraining': 'started'}
ANSWER = ('The Challenger from retraining event #2 was rejected. Its overall RMSE was better (329.87 s vs '
          '336.21 s), but it failed the segment gate: its error on JFK Airport trips was more than 10% worse '
          'than the Champion\'s. The Champion (v2) stayed in production. [Source 1]')

STATIC = {
    '/health': {'status': 'ok', 'model_loaded': True}, '/model/info': MODEL, '/monitoring/latest': RUNS[0],
    '/monitoring/history': RUNS, '/monitoring/feature-scores': FSCORES, '/monitoring/retraining-events': EVENTS,
    '/monitoring/prediction-logs': LOGS,
}
held = {}
def handle(route):
    path = route.request.url.split('/api', 1)[1].split('?')[0]
    if path in ('/predict', '/chat', '/monitoring/run'):
        held[path] = route; return
    route.fulfill(status=200, content_type='application/json', body=json.dumps(STATIC.get(path, {})))
def release(path, body):
    held.pop(path).fulfill(status=200, content_type='application/json', body=json.dumps(body))

BOXES = {}
def boxes(page, name, selectors):
    out = {}
    for key, sel in selectors.items():
        b = page.locator(sel).first.bounding_box()
        sy = page.evaluate('window.scrollY')
        out[key] = [b['x'], b['y'] + sy, b['width'], b['height']] if b else None
    BOXES.setdefault(name, {}).update(out)
def shot(page, name, full=True):
    page.wait_for_timeout(350)
    page.evaluate('document.fonts.ready')
    page.screenshot(path=os.path.join(OUT, name + '.png'), full_page=full)
    BOXES.setdefault(name, {})['_size'] = page.evaluate('[document.documentElement.scrollWidth, document.documentElement.scrollHeight]')

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='msedge')
    ctx = browser.new_context(viewport={'width': 1440, 'height': 810}, device_scale_factor=2)
    page = ctx.new_page()
    page.route('**/api/**', handle)
    page.add_style_tag  # noqa
    def go(path):
        page.goto(BASE + path); page.wait_for_load_state('networkidle')
        page.add_style_tag(content='::-webkit-scrollbar{display:none} html{scrollbar-width:none}')

    go('/'); shot(page, 'home')
    go('/overview'); shot(page, 'overview')
    boxes(page, 'overview', {'stats': 'main .grid >> nth=0', 'trend': 'text=Overall drift score >> xpath=ancestor::section[1]',
                             'breakdown': 'text=Detector breakdown >> xpath=ancestor::section[1]'})
    go('/predictions/try'); shot(page, 'predict_form')
    boxes(page, 'predict_form', {'button': 'button:has-text("Predict trip duration")', 'form': 'form'})
    page.click('button:has-text("Predict trip duration")'); release('/predict', PREDICT)
    page.wait_for_selector('text=Estimated trip duration'); shot(page, 'predict_result')
    boxes(page, 'predict_result', {'result': 'text=Estimated trip duration >> xpath=ancestor::div[2]'})
    go('/predictions/log'); shot(page, 'predict_log')

    go('/monitoring/run')

    page.set_input_files('input[type=file]', {'name': 'yellow_tripdata_2026-06.parquet', 'mimeType': 'application/octet-stream',
                                              'buffer': b'0' * (48_700_000)})
    page.fill('input[placeholder="For example: June 2026"]', 'June 2026'); page.locator('input[placeholder]').blur()
    shot(page, 'run_ready')
    boxes(page, 'run_ready', {'drop': 'button:has-text("click to choose")', 'run': 'button:has-text("Run monitoring")'})
    page.click('button:has-text("Run monitoring")'); page.wait_for_selector('text=Monitoring in progress')
    shot(page, 'run_busy')
    boxes(page, 'run_busy', {'stop': 'button:has-text("Stop")', 'busy': 'text=Monitoring in progress >> xpath=ancestor::section[1]'})
    release('/monitoring/run', RUN_RESULT); page.wait_for_selector('text=Monitoring completed')
    shot(page, 'run_done')
    boxes(page, 'run_done', {'summary': 'text=Monitoring completed >> xpath=ancestor::div[2]',
                             'details': 'text=Started in the background'})

    go('/monitoring/history'); shot(page, 'history')
    go('/monitoring/features'); shot(page, 'features')
    go('/retraining'); shot(page, 'retraining')
    boxes(page, 'retraining', {'latest': 'main .grid >> nth=0', 'gates': 'text=Validation gates >> xpath=ancestor::section[1]'})

    go('/assistant'); shot(page, 'chat_empty')
    page.fill('input[aria-label="Your question"]', 'Why was the challenger rejected?'); shot(page, 'chat_typed')
    boxes(page, 'chat_typed', {'ask': 'button:has-text("Ask")', 'input': 'input[aria-label="Your question"]'})
    page.click('button:has-text("Ask")'); page.wait_for_selector('text=Retrieving context'); shot(page, 'chat_pending')
    release('/chat', {'answer': ANSWER}); page.wait_for_selector('text=[Source 1]'); shot(page, 'chat_answer')
    boxes(page, 'chat_answer', {'answer': 'text=[Source 1]'})

    go('/architecture'); shot(page, 'architecture')
    boxes(page, 'architecture', {'diagram': 'svg[role=img]', 'routes': 'text=API routing >> xpath=ancestor::section[1]'})
    browser.close()

json.dump(BOXES, open(os.path.join(OUT, 'boxes.json'), 'w'), indent=1)
print(json.dumps({k: v.get('_size') for k, v in BOXES.items()}))
