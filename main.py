import webview
import os
import sys

# Pega a porta do ambiente (caso você altere no .bat) ou usa 5000 como padrao
porta = os.environ.get('PORT', '5000')
url = f"http://localhost:{porta}"

if __name__ == '__main__':
    print(f"Iniciando janela Totem apontando para {url}...")
    print("Certifique-se de que o iniciar_sistema.bat (Servidor Node) ja esta rodando!")
    
    # Cria a janela nativa do Desktop (Sem abas, sem menu, como aplicativo nativo)
    webview.create_window(
        title='Memórias que Transformam - Galeria Totem', 
        url=url, 
        width=1280, 
        height=800,
        fullscreen=True, # Tela cheia ativada para proteger o evento (Modo Totem)
        resizable=True
    )

    # Inicia a interface grafica da biblioteca WebView
    webview.start()