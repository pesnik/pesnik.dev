.PHONY: deploy secret secret-key dev tail

deploy:
	npx wrangler deploy worker.js

secret:
	npx wrangler secret put GATEWAY_URL

secret-key:
	npx wrangler secret put GATEWAY_API_KEY

dev:
	npx wrangler dev worker.js

tail:
	npx wrangler tail
