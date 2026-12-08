import { check } from 'k6';
import http from 'k6/http';

const api = 'http://127.0.0.1:3001/api/v1/health/ready';
const web = 'http://127.0.0.1:3000/';
const requestOptions = { timeout: '3s', redirects: 0 };

const scenario = (exec, rate, preAllocatedVUs) => ({
  executor: 'constant-arrival-rate',
  exec,
  rate,
  timeUnit: '1s',
  duration: '15s',
  preAllocatedVUs,
});

export const options = {
  scenarios: {
    api: scenario('probeApi', 10, 8),
    web: scenario('probeWeb', 2, 4),
  },
  thresholds: {
    'checks{scenario:api}': ['rate==1'],
    'checks{scenario:web}': ['rate==1'],
    'http_req_failed{scenario:api}': ['rate==0'],
    'http_req_failed{scenario:web}': ['rate==0'],
    'http_req_duration{scenario:api}': ['p(95)<250'],
    'http_req_duration{scenario:web}': ['p(95)<750'],
    'http_reqs{scenario:api}': ['count>=145'],
    'http_reqs{scenario:web}': ['count>=29'],
    dropped_iterations: ['count==0'],
  },
};

export function setup() {
  const ready = http.get(api, requestOptions);
  const home = http.get(web, requestOptions);
  if (ready.status !== 200 || home.status !== 200) {
    throw new Error(
      'Start the migrated local API and web app before running the performance check',
    );
  }
}

export function probeApi() {
  const response = http.get(api, requestOptions);
  check(response, {
    'API readiness is successful': (res) =>
      res.status === 200 && res.json('data.status') === 'ready',
  });
}

export function probeWeb() {
  const response = http.get(web, requestOptions);
  check(response, {
    'Web homepage renders with a connected API': (res) =>
      res.status === 200 && typeof res.body === 'string' && res.body.includes('API connected'),
  });
}
