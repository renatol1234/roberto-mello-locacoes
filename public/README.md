
```md
# 🌾 Roberto Mello Locações

Sistema web completo para **gestão e divulgação de propriedades rurais para locação**, composto por:

- 🌐 **Site público** para clientes visualizarem propriedades
- 🛠️ **Painel administrativo (Dashboard)** para gerenciamento interno

O projeto utiliza **Firebase Realtime Database** como backend e foi desenvolvido com foco educacional e prático.

---

## 📌 Visão Geral do Sistema

### 🔹 Site Público
Área destinada aos visitantes interessados em alugar propriedades rurais.

Funcionalidades:
- Listagem dinâmica de propriedades
- Filtros avançados (tipo, estrutura, tamanho, preço)
- Ordenação de resultados
- Página de detalhes da propriedade
- Registro de visualizações
- Envio de leads (interessados)
- Interface responsiva

### 🔹 Painel Administrativo (Dashboard)
Área restrita para administração do sistema.

Funcionalidades:
- Dashboard com estatísticas:
  - Propriedades ativas
  - Total de visualizações
  - Leads do dia
  - Corretores ativos
- Cadastro de propriedades
- Gerenciamento de propriedades
- Gerenciamento de leads
- Integração direta com Firebase
- Layout responsivo com sidebar

---

## 🛠️ Tecnologias Utilizadas

- **HTML5**
- **CSS3**
- **JavaScript (Vanilla)**
- **Firebase Realtime Database**
- **Firebase Storage**
- **Firebase Authentication**
- **Font Awesome**

---

## 📂 Estrutura do Projeto

```

/public
│── index.html            # Site público (listagem)
│── detalhes.html         # Detalhes da propriedade
│── estilo.css            # Estilos do site público
│── app.js                # Lógica principal do site
│
/admin
│── index.html            # Dashboard administrativo
│── cadastro.html         # Cadastro de propriedades
│── listagem.html         # Gerenciamento de propriedades
│── leads.html            # Gerenciamento de leads
│── admin.css             # Estilos do painel admin
│
/firebase
│── firebase-config.js    # Configuração do Firebase

````

*(A estrutura pode variar conforme organização do repositório)*

---

## 🔥 Firebase

O sistema utiliza o **Firebase Realtime Database** para:

- Armazenar propriedades
- Registrar visualizações
- Salvar leads
- Gerenciar corretores
- Autenticação de usuários administrativos

Bibliotecas usadas:
- firebase-app
- firebase-database
- firebase-auth
- firebase-storage

---

## ▶️ Como Executar o Projeto

### Opção 1 – Execução Local
1. Clone o repositório:
   ```bash
   git clone https://github.com/seu-usuario/seu-repositorio.git
````

2. Abra:

   * `public/index.html` → Site público
   * `admin/index.html` → Painel administrativo

### Opção 2 – Firebase Hosting

1. Instale o Firebase CLI:

   ```bash
   npm install -g firebase-tools
   ```
2. Login:

   ```bash
   firebase login
   ```
3. Inicialize:

   ```bash
   firebase init
   ```
4. Deploy:

   ```bash
   firebase deploy
   ```

---

## 🎯 Objetivo do Projeto

Projeto desenvolvido para fins **educacionais**, com foco em:

* Desenvolvimento Web Front-end
* Integração com banco de dados em tempo real
* Separação de áreas pública e administrativa
* Aplicação de lógica de negócios em JavaScript
* Criação de dashboards e sistemas de gestão

---

## 👨‍💻 Autor

**Renato L.**
Projeto acadêmico e de portfólio.

---

## 📄 Licença

Projeto de uso educacional.
Livre para estudo, adaptação e melhoria.

```

---


```
