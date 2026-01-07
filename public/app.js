// public/app.js - APLICAÇÃO PRINCIPAL DO SITE PÚBLICO

// ========== CONFIGURAÇÃO DO FIREBASE ==========
const firebaseConfig = {
    apiKey: "AIzaSyBFgLMCVrEnWRgnzfxzJ4UjAMSthq2twU0",
    authDomain: "batepapo-4275a.firebaseapp.com",
    databaseURL: "https://batepapo-4275a.firebaseio.com",
    projectId: "batepapo-4275a",
    storageBucket: "batepapo-4275a.appspot.com",
    messagingSenderId: "604812169447",
    appId: "1:604812169447:web:432ebc0826697d0b859242",
    measurementId: "G-5134VLR886"
};

// Inicializar Firebase
let database;
try {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
    database = firebase.database();
    console.log('✅ Firebase inicializado com sucesso');
} catch (error) {
    console.error('❌ Erro ao inicializar Firebase:', error);
}

// Referências do Firebase
const propriedadesRef = database ? database.ref('propriedades') : null;

// ========== SISTEMA DE FILTROS ==========
class FiltroService {
    constructor() {
        this.filtrosAtivos = {
            tipos: [],
            estruturas: [],
            minAlqueires: 1,
            maxAlqueires: 100,
            maxPreco: 50000
        };
    }

    aplicarFiltros(propriedades) {
        return propriedades.filter(prop => {
            // Filtrar por tipo
            if (this.filtrosAtivos.tipos.length > 0) {
                if (!this.filtrosAtivos.tipos.includes(prop.tipo)) {
                    return false;
                }
            }

            // Filtrar por estruturas
            if (this.filtrosAtivos.estruturas.length > 0) {
                if (!prop.estruturas || !Array.isArray(prop.estruturas)) return false;
                
                const possuiTodasEstruturas = this.filtrosAtivos.estruturas.every(
                    estrutura => prop.estruturas.includes(estrutura)
                );
                if (!possuiTodasEstruturas) return false;
            }

            // Filtrar por tamanho
            const tamanho = prop.tamanhoAlqueires || 0;
            if (tamanho < this.filtrosAtivos.minAlqueires || 
                tamanho > this.filtrosAtivos.maxAlqueires) {
                return false;
            }

            // Filtrar por preço
            const preco = prop.valorMensal || 0;
            if (preco > this.filtrosAtivos.maxPreco) {
                return false;
            }

            return true;
        });
    }

    atualizarFiltros(novosFiltros) {
        this.filtrosAtivos = { ...this.filtrosAtivos, ...novosFiltros };
    }

    limparFiltros() {
        this.filtrosAtivos = {
            tipos: [],
            estruturas: [],
            minAlqueires: 1,
            maxAlqueires: 100,
            maxPreco: 50000
        };
    }
}

// ========== SISTEMA DE LOCALIZAÇÃO/GPS ==========
class LocalizacaoService {
    constructor() {
        this.usuarioLat = null;
        this.usuarioLng = null;
        this.permissoes = false;
    }

    async obterLocalizacao() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject('Geolocalização não suportada pelo navegador');
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.usuarioLat = position.coords.latitude;
                    this.usuarioLng = position.coords.longitude;
                    this.permissoes = true;
                    
                    // Salvar no localStorage
                    localStorage.setItem('userLocation', JSON.stringify({
                        lat: this.usuarioLat,
                        lng: this.usuarioLng,
                        timestamp: Date.now()
                    }));
                    
                    resolve({
                        lat: this.usuarioLat,
                        lng: this.usuarioLng
                    });
                },
                (error) => {
                    let mensagem = 'Erro ao obter localização: ';
                    switch(error.code) {
                        case error.PERMISSION_DENIED:
                            mensagem += 'Permissão negada pelo usuário';
                            break;
                        case error.POSITION_UNAVAILABLE:
                            mensagem += 'Localização indisponível';
                            break;
                        case error.TIMEOUT:
                            mensagem += 'Tempo de requisição esgotado';
                            break;
                        default:
                            mensagem += 'Erro desconhecido';
                    }
                    reject(mensagem);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 0
                }
            );
        });
    }

    // Calcular distância entre duas coordenadas (Haversine formula)
    calcularDistancia(lat1, lon1, lat2, lon2) {
        const R = 6371; // Raio da Terra em km
        const dLat = this.toRad(lat2 - lat1);
        const dLon = this.toRad(lon2 - lon1);
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) * 
            Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c; // Distância em km
    }

    toRad(valor) {
        return valor * Math.PI / 180;
    }

    // Ordenar propriedades por proximidade
    ordenarPorProximidade(propriedades) {
        if (!this.usuarioLat || !this.usuarioLng) {
            return propriedades;
        }

        return propriedades.map(prop => {
            if (prop.latitude && prop.longitude) {
                prop.distancia = this.calcularDistancia(
                    this.usuarioLat,
                    this.usuarioLng,
                    prop.latitude,
                    prop.longitude
                );
            } else {
                prop.distancia = null;
            }
            return prop;
        }).sort((a, b) => {
            if (a.distancia === null) return 1;
            if (b.distancia === null) return -1;
            return a.distancia - b.distancia;
        });
    }
}

// ========== INSTÂNCIAS GLOBAIS ==========
const filtroService = new FiltroService();
const localizacaoService = new LocalizacaoService();

// ========== APLICAÇÃO PRINCIPAL ==========
class App {
    constructor() {
        this.propriedades = [];
        this.init();
    }

    async init() {
        console.log('🚀 Inicializando aplicação...');
        
        // Verificar se Firebase está disponível
        if (!database || !propriedadesRef) {
            this.mostrarErro('Sistema temporariamente indisponível. Tente novamente mais tarde.');
            return;
        }

        try {
            // Configurar eventos
            this.setupEventListeners();
            
            // Tentar obter localização salva
            this.recuperarLocalizacaoSalva();
            
            // Carregar propriedades
            await this.carregarPropriedades();
            
            console.log('✅ Aplicação inicializada com sucesso');
        } catch (error) {
            console.error('❌ Erro na inicialização:', error);
            this.mostrarErro('Erro ao carregar o sistema. Recarregue a página.');
        }
    }

    setupEventListeners() {
        console.log('⚙️ Configurando eventos...');
        
        // Botão de localização
        const btnLocalizacao = document.getElementById('btnLocalizacao');
        if (btnLocalizacao) {
            btnLocalizacao.addEventListener('click', () => {
                this.obterLocalizacaoUsuario();
            });
            console.log('✅ Botão de localização configurado');
        }

        // Botão aplicar filtros
        const btnAplicarFiltros = document.getElementById('btnAplicarFiltros');
        if (btnAplicarFiltros) {
            btnAplicarFiltros.addEventListener('click', () => {
                this.aplicarFiltros();
            });
            console.log('✅ Botão aplicar filtros configurado');
        }

        // Botão limpar filtros
        const btnLimparFiltros = document.getElementById('btnLimparFiltros');
        if (btnLimparFiltros) {
            btnLimparFiltros.addEventListener('click', () => {
                this.limparFiltros();
            });
            console.log('✅ Botão limpar filtros configurado');
        }

        // Range de alqueires
        const tamanhoRange = document.getElementById('tamanhoRange');
        if (tamanhoRange) {
            tamanhoRange.addEventListener('input', (e) => {
                const valorAlqueires = document.getElementById('maxAlqueires');
                if (valorAlqueires) {
                    valorAlqueires.textContent = e.target.value;
                }
            });
            console.log('✅ Range de alqueires configurado');
        }

        // Range de preço
        const precoRange = document.getElementById('precoRange');
        if (precoRange) {
            precoRange.addEventListener('input', (e) => {
                const valor = parseInt(e.target.value).toLocaleString('pt-BR');
                const valorMaximo = document.getElementById('valorMaximo');
                if (valorMaximo) {
                    valorMaximo.textContent = valor;
                }
            });
            console.log('✅ Range de preço configurado');
        }

        // Ordenação
        const ordenacaoSelect = document.getElementById('ordenacao');
        if (ordenacaoSelect) {
            ordenacaoSelect.addEventListener('change', (e) => {
                this.ordenarPropriedades(e.target.value);
            });
            console.log('✅ Select de ordenação configurado');
        }
    }

    recuperarLocalizacaoSalva() {
        try {
            const localizacaoSalva = localStorage.getItem('userLocation');
            if (localizacaoSalva) {
                const { lat, lng, timestamp } = JSON.parse(localizacaoSalva);
                
                // Verificar se a localização tem menos de 1 hora
                if (Date.now() - timestamp < 3600000) {
                    localizacaoService.usuarioLat = lat;
                    localizacaoService.usuarioLng = lng;
                    localizacaoService.permissoes = true;
                    console.log('📍 Localização recuperada do cache');
                }
            }
        } catch (error) {
            console.error('Erro ao recuperar localização:', error);
        }
    }

    async obterLocalizacaoUsuario() {
        try {
            const btn = document.getElementById('btnLocalizacao');
            if (!btn) return;

            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Obtendo...';
            btn.disabled = true;

            await localizacaoService.obterLocalizacao();
            
            btn.innerHTML = '<i class="fas fa-check"></i> Localização obtida!';
            btn.classList.add('localizacao-ativa');
            
            // Reordenar propriedades
            this.ordenarPropriedades('proximidade');
            
            // Restaurar botão após 2 segundos
            setTimeout(() => {
                btn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Usar minha localização';
                btn.disabled = false;
                btn.classList.remove('localizacao-ativa');
            }, 2000);

            console.log('📍 Localização obtida com sucesso');

        } catch (error) {
            console.error('Erro ao obter localização:', error);
            alert('Erro ao obter localização: ' + error);
            
            const btn = document.getElementById('btnLocalizacao');
            if (btn) {
                btn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Usar minha localização';
                btn.disabled = false;
            }
        }
    }

    async carregarPropriedades() {
        try {
            const lista = document.getElementById('listaPropriedades');
            const contador = document.getElementById('contadorResultados');
            
            if (lista) {
                lista.innerHTML = '<div class="carregando"><i class="fas fa-spinner fa-spin"></i> Carregando propriedades...</div>';
            }

            console.log('📡 Buscando propriedades no Firebase...');
            
            // Buscar propriedades ativas no Realtime Database
            const snapshot = await propriedadesRef
                .orderByChild('ativo')
                .equalTo(true)
                .once('value');

            this.propriedades = [];
            snapshot.forEach((childSnapshot) => {
                const propriedade = childSnapshot.val();
                propriedade.id = childSnapshot.key;
                
                // Garantir que todos os campos necessários existam
                if (propriedade.ativo !== false) {
                    // Garantir que fotos seja um array válido
                    if (!propriedade.fotos || !Array.isArray(propriedade.fotos)) {
                        propriedade.fotos = [];
                    }
                    
                    // Garantir que estruturas seja um array válido
                    if (!propriedade.estruturas || !Array.isArray(propriedade.estruturas)) {
                        propriedade.estruturas = [];
                    }
                    
                    this.propriedades.push(propriedade);
                }
            });

            console.log(`✅ ${this.propriedades.length} propriedade(s) carregada(s)`);

            if (contador) {
                contador.textContent = `${this.propriedades.length} propriedade(s) encontrada(s)`;
            }

            // Aplicar ordenação inicial (proximidade se tiver localização)
            const propriedadesOrdenadas = localizacaoService.ordenarPorProximidade(this.propriedades);
            this.exibirPropriedades(propriedadesOrdenadas);

        } catch (error) {
            console.error('❌ Erro ao carregar propriedades:', error);
            this.mostrarErro('Erro ao carregar propriedades. Tente novamente mais tarde.');
        }
    }

    mostrarErro(mensagem) {
        const lista = document.getElementById('listaPropriedades');
        if (lista) {
            lista.innerHTML = `
                <div class="erro-mensagem">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Ops! Algo deu errado</h3>
                    <p>${mensagem}</p>
                    <button onclick="window.location.reload()" class="btn-recargar">
                        <i class="fas fa-redo"></i> Tentar novamente
                    </button>
                </div>
            `;
        }
        
        const contador = document.getElementById('contadorResultados');
        if (contador) {
            contador.textContent = 'Erro ao carregar';
        }
    }

    exibirPropriedades(propriedades) {
        const lista = document.getElementById('listaPropriedades');
        const contador = document.getElementById('contadorResultados');
        
        if (!lista) return;
        
        if (propriedades.length === 0) {
            lista.innerHTML = `
                <div class="nenhuma-propriedade">
                    <i class="fas fa-search"></i>
                    <h3>Nenhuma propriedade encontrada</h3>
                    <p>Tente ajustar os filtros de busca</p>
                </div>
            `;
            if (contador) {
                contador.textContent = 'Nenhuma propriedade encontrada';
            }
            return;
        }

        if (contador) {
            contador.textContent = `${propriedades.length} propriedade(s) encontrada(s)`;
        }
        
        console.log(`🎨 Exibindo ${propriedades.length} propriedades...`);
        
        lista.innerHTML = propriedades.map(prop => this.criarCardPropriedade(prop)).join('');
        
        // Adicionar eventos aos cards
        document.querySelectorAll('.propriedade-card').forEach((card, index) => {
            card.addEventListener('click', (e) => {
                // Não redirecionar se clicar em botões dentro do card
                if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
                    return;
                }
                
                const id = card.dataset.id;
                if (id) {
                    window.location.href = `detalhes.html?id=${id}`;
                }
            });
        });
        
        console.log('✅ Propriedades exibidas com sucesso');
    }

    criarCardPropriedade(propriedade) {
        // Obter a primeira foto (se houver) ou usar imagem padrão
        const primeiraFoto = propriedade.fotos && propriedade.fotos.length > 0 
            ? propriedade.fotos[0] 
            : '../assets/imagens/default.jpg';
        
        // Calcular distância se houver localização do usuário
        let distanciaHtml = '';
        if (propriedade.distancia !== undefined && propriedade.distancia !== null) {
            distanciaHtml = `<span class="distancia"><i class="fas fa-map-marker-alt"></i> ${propriedade.distancia.toFixed(1)} km</span>`;
        }
        
        // Gerar HTML das estruturas (máximo 3)
        let estruturasHtml = '';
        if (propriedade.estruturas && propriedade.estruturas.length > 0) {
            estruturasHtml = propriedade.estruturas.slice(0, 3).map(est => 
                `<span class="caracteristica">${this.formatarEstrutura(est)}</span>`
            ).join('');
        }
        
        // Formatar valor
        const valorFormatado = propriedade.valorMensal 
            ? `R$ ${propriedade.valorMensal.toLocaleString('pt-BR')}/mês`
            : 'Consulte valor';
        
        // Truncar descrição se for muito longa
        const descricao = propriedade.descricao || '';
        const descricaoTruncada = descricao.length > 100 
            ? descricao.substring(0, 100) + '...' 
            : descricao;
        
        return `
            <div class="propriedade-card" data-id="${propriedade.id}">
                <div class="propriedade-imagem">
                    <img src="${primeiraFoto}" 
                         alt="${propriedade.titulo || 'Propriedade'}"
                         loading="lazy"
                         onerror="this.onerror=null; this.src='../assets/imagens/default.jpg';">
                    ${propriedade.fotos && propriedade.fotos.length > 1 ? 
                        '<div class="foto-contador"><i class="fas fa-camera"></i> ' + propriedade.fotos.length + '</div>' : ''}
                </div>
                <div class="propriedade-info">
                    <h3 class="propriedade-titulo">${propriedade.titulo || 'Propriedade sem título'}</h3>
                    <p class="propriedade-local">
                        <i class="fas fa-map-pin"></i> ${propriedade.cidade || ''} - ${propriedade.estado || ''}
                        ${distanciaHtml}
                    </p>
                    
                    <div class="propriedade-caracteristicas">
                        <span class="caracteristica"><i class="fas fa-ruler-combined"></i> ${propriedade.tamanhoAlqueires || 0} alq</span>
                        ${estruturasHtml}
                    </div>
                    
                    <p class="propriedade-descricao">${descricaoTruncada}</p>
                    
                    <div class="propriedade-footer">
                        <div class="propriedade-preco">
                            <i class="fas fa-tag"></i> ${valorFormatado}
                        </div>
                        <button class="btn-detalhes" onclick="window.location.href='detalhes.html?id=${propriedade.id}'">
                            <i class="fas fa-eye"></i> Ver detalhes
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    formatarEstrutura(estrutura) {
        const estruturasMap = {
            'agua': '<i class="fas fa-tint"></i> Água',
            'energia': '<i class="fas fa-bolt"></i> Energia',
            'casa': '<i class="fas fa-home"></i> Casa',
            'curral': '<i class="fas fa-horse"></i> Curral',
            'maquinario': '<i class="fas fa-tractor"></i> Máquinas',
            'cerca': '<i class="fas fa-fence"></i> Cercada',
            'garagem': '<i class="fas fa-garage"></i> Garagem',
            'frigorifico': '<i class="fas fa-snowflake"></i> Frigorífico',
            'silos': '<i class="fas fa-warehouse"></i> Silo',
            'pomar': '<i class="fas fa-apple-alt"></i> Pomar',
            'represa': '<i class="fas fa-water"></i> Represa',
            'internet': '<i class="fas fa-wifi"></i> Internet'
        };
        return estruturasMap[estrutura] || `<i class="fas fa-check"></i> ${estrutura}`;
    }

    aplicarFiltros() {
        console.log('🔍 Aplicando filtros...');
        
        // Coletar filtros do formulário
        const tipos = Array.from(document.querySelectorAll('input[name="tipo"]:checked'))
            .map(cb => cb.value);
        
        const estruturas = Array.from(document.querySelectorAll('input[name="estrutura"]:checked'))
            .map(cb => cb.value);
        
        const maxAlqueiresEl = document.getElementById('maxAlqueires');
        const maxAlqueires = maxAlqueiresEl ? parseInt(maxAlqueiresEl.textContent) : 100;
        
        const precoRange = document.getElementById('precoRange');
        const maxPreco = precoRange ? parseInt(precoRange.value) : 50000;

        console.log('Filtros aplicados:', { tipos, estruturas, maxAlqueires, maxPreco });

        // Atualizar serviço de filtros
        filtroService.atualizarFiltros({
            tipos,
            estruturas,
            maxAlqueires,
            maxPreco
        });

        // Aplicar filtros
        const propriedadesFiltradas = filtroService.aplicarFiltros(this.propriedades);
        
        // Aplicar ordenação atual
        const ordenacaoSelect = document.getElementById('ordenacao');
        const ordenacao = ordenacaoSelect ? ordenacaoSelect.value : 'proximidade';
        const propriedadesOrdenadas = this.ordenarPropriedadesLista(propriedadesFiltradas, ordenacao);
        
        // Exibir resultado
        this.exibirPropriedades(propriedadesOrdenadas);
        
        console.log(`✅ ${propriedadesFiltradas.length} propriedade(s) após filtros`);
    }

    limparFiltros() {
        console.log('🧹 Limpando filtros...');
        
        // Limpar checkboxes
        document.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
        
        // Resetar ranges
        const tamanhoRange = document.getElementById('tamanhoRange');
        const maxAlqueires = document.getElementById('maxAlqueires');
        const precoRange = document.getElementById('precoRange');
        const valorMaximo = document.getElementById('valorMaximo');
        
        if (tamanhoRange) tamanhoRange.value = 100;
        if (maxAlqueires) maxAlqueires.textContent = '100';
        if (precoRange) precoRange.value = 50000;
        if (valorMaximo) valorMaximo.textContent = '50.000';

        // Limpar filtros
        filtroService.limparFiltros();
        
        // Exibir todas as propriedades
        const ordenacaoSelect = document.getElementById('ordenacao');
        const ordenacao = ordenacaoSelect ? ordenacaoSelect.value : 'proximidade';
        const propriedadesOrdenadas = this.ordenarPropriedadesLista(this.propriedades, ordenacao);
        this.exibirPropriedades(propriedadesOrdenadas);
        
        console.log('✅ Filtros limpos');
    }

    ordenarPropriedades(tipo) {
        console.log(`📊 Ordenando por: ${tipo}`);
        const propriedadesOrdenadas = this.ordenarPropriedadesLista(this.propriedades, tipo);
        this.exibirPropriedades(propriedadesOrdenadas);
    }

    ordenarPropriedadesLista(propriedades, tipo) {
        const copia = [...propriedades];
        
        switch(tipo) {
            case 'proximidade':
                return localizacaoService.ordenarPorProximidade(copia);
                
            case 'preco_asc':
                return copia.sort((a, b) => (a.valorMensal || 0) - (b.valorMensal || 0));
                
            case 'preco_desc':
                return copia.sort((a, b) => (b.valorMensal || 0) - (a.valorMensal || 0));
                
            case 'tamanho_desc':
                return copia.sort((a, b) => (b.tamanhoAlqueires || 0) - (a.tamanhoAlqueires || 0));
                
            default:
                return copia;
        }
    }
}

// ========== CSS ADICIONAL PARA MELHORAR A EXPERIÊNCIA ==========
const estiloAdicional = `
    .carregando {
        text-align: center;
        padding: 3rem;
        color: #666;
        font-size: 1.2rem;
        grid-column: 1 / -1;
    }
    
    .carregando i {
        margin-right: 10px;
        font-size: 1.5rem;
    }
    
    .erro-mensagem {
        text-align: center;
        padding: 3rem;
        color: #721c24;
        background: #f8d7da;
        border-radius: 10px;
        grid-column: 1 / -1;
    }
    
    .erro-mensagem i {
        font-size: 3rem;
        margin-bottom: 1rem;
        color: #dc3545;
    }
    
    .btn-recargar {
        margin-top: 1rem;
        padding: 10px 20px;
        background: #dc3545;
        color: white;
        border: none;
        border-radius: 5px;
        cursor: pointer;
        font-weight: bold;
    }
    
    .btn-recargar:hover {
        background: #c82333;
    }
    
    .nenhuma-propriedade {
        text-align: center;
        padding: 3rem;
        color: #6c757d;
        grid-column: 1 / -1;
    }
    
    .nenhuma-propriedade i {
        font-size: 3rem;
        margin-bottom: 1rem;
        color: #6c757d;
    }
    
    .propriedade-imagem {
        position: relative;
    }
    
    .foto-contador {
        position: absolute;
        top: 10px;
        right: 10px;
        background: rgba(0,0,0,0.7);
        color: white;
        padding: 5px 10px;
        border-radius: 20px;
        font-size: 0.8rem;
    }
    
    .localizacao-ativa {
        background: #4CAF50 !important;
        color: white !important;
    }
    
    .distancia {
        display: inline-block;
        margin-left: 10px;
        padding: 3px 8px;
        background: #e8f5e9;
        color: #2e7d32;
        border-radius: 12px;
        font-size: 0.8rem;
        font-weight: 500;
    }
    
    .caracteristica i {
        margin-right: 5px;
    }
    
    .propriedade-preco i {
        margin-right: 5px;
        color: #4CAF50;
    }
`;

// Adicionar estilos ao documento
if (!document.querySelector('#app-estilos-adicionais')) {
    const style = document.createElement('style');
    style.id = 'app-estilos-adicionais';
    style.textContent = estiloAdicional;
    document.head.appendChild(style);
}

// ========== INICIALIZAÇÃO DA APLICAÇÃO ==========
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOM carregado, inicializando aplicação...');
    
    // Verificar se Firebase está disponível
    if (typeof firebase === 'undefined') {
        console.error('❌ Firebase não carregado!');
        
        // Tentar carregar Firebase dinamicamente
        const firebaseScript = document.createElement('script');
        firebaseScript.src = 'https://www.gstatic.com/firebasejs/8.10.0/firebase-app.js';
        firebaseScript.onload = () => {
            const databaseScript = document.createElement('script');
            databaseScript.src = 'https://www.gstatic.com/firebasejs/8.10.0/firebase-database.js';
            databaseScript.onload = () => {
                console.log('✅ Firebase carregado dinamicamente');
                setTimeout(() => {
                    const app = new App();
                }, 500);
            };
            document.head.appendChild(databaseScript);
        };
        document.head.appendChild(firebaseScript);
    } else {
        // Firebase já está carregado, inicializar o app
        setTimeout(() => {
            const app = new App();
        }, 500);
    }
});

// ========== FUNÇÕES ÚTEIS GLOBAIS ==========
window.formatarTelefone = function(telefone) {
    return telefone
        .replace(/\D/g, '')
        .replace(/^(\d{2})(\d)/g, '($1) $2')
        .replace(/(\d)(\d{4})$/, '$1-$2');
};

window.formatarValor = function(valor) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(valor);
};

// ========== FUNÇÃO PARA TESTAR O IMGBB ==========
window.testarImagemImgBB = function(url) {
    if (!url || !url.includes('i.ibb.co') || !url.includes('imgbb.com')) {
        return url; // Retorna a URL original se não for do ImgBB
    }
    
    // Adicionar parâmetros para otimização se necessário
    // O ImgBB já fornece URLs otimizadas
    return url;
};