docker build -t chatbot-api-2 .

docker run -p 3000:3000 `
-e PORT=3000 `
-e GEMINI_API_KEY=AIzaSyAWCpxTc_le5U1976KQ2hAOy0uHrE7wkTo `
chatbot-api-2

az acr login --name chatbotapi

docker tag chatbot-api-2 chatbotapi.azurecr.io/chatbot-api-2

docker push chatbotapi.azurecr.io/chatbot-api-2