// firebase/firebase-helpers.js
// Funções auxiliares para Firebase - Versão compatível

// Obter referências globais
function getDatabase() {
    return firebase.database();
}

function getStorage() {
    return firebase.storage();
}

function getAuth() {
    return firebase.auth();
}

// Firebase Helpers
const FirebaseHelpers = {
    
    // Gerar ID único
    gerarId: function() {
        return firebase.database().ref().push().key;
    },
    
    // Upload de múltiplas imagens para Storage
    uploadImagens: async function(files, propriedadeId) {
        try {
            const storage = getStorage();
            const urls = [];
            
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const nomeArquivo = `propriedades/${propriedadeId}/${Date.now()}_${i}_${file.name}`;
                const storageRef = storage.ref(nomeArquivo);
                
                // Upload do arquivo
                const snapshot = await storageRef.put(file);
                
                // Obter URL de download
                const downloadURL = await snapshot.ref.getDownloadURL();
                urls.push(downloadURL);
                
                // Progresso (opcional)
                const progress = ((i + 1) / files.length) * 100;
                console.log(`Upload progress: ${progress.toFixed(2)}%`);
            }
            
            return urls;
            
        } catch (error) {
            console.error('Erro no upload de imagens:', error);
            throw error;
        }
    },
    
    // Upload de uma única imagem
    uploadImagem: async function(file, propriedadeId, indice = 0) {
        try {
            const storage = getStorage();
            const nomeArquivo = `propriedades/${propriedadeId}/${Date.now()}_${indice}_${file.name}`;
            const storageRef = storage.ref(nomeArquivo);
            
            const snapshot = await storageRef.put(file);
            const downloadURL = await snapshot.ref.getDownloadURL();
            
            return downloadURL;
            
        } catch (error) {
            console.error('Erro no upload de imagem:', error);
            throw error;
        }
    },
    
    // Deletar imagens do Storage
    deletarImagens: async function(urls) {
        try {
            const storage = getStorage();
            
            for (const url of urls) {
                // Extrair caminho da URL
                const matches = url.match(/propriedades%2F([^?]+)/);
                if (matches && matches[1]) {
                    const path = decodeURIComponent(matches[1]);
                    const ref = storage.ref(path);
                    await ref.delete();
                }
            }
        } catch (error) {
            console.error('Erro ao deletar imagens:', error);
        }
    },
    
    // Buscar propriedades com filtros
    buscarPropriedades: async function(filtros = {}) {
        try {
            const database = getDatabase();
            let query = database.ref('propriedades');
            
            // Aplicar filtros básicos
            if (filtros.ativo !== undefined) {
                query = query.orderByChild('ativo').equalTo(filtros.ativo);
            }
            
            const snapshot = await query.once('value');
            const propriedades = [];
            
            snapshot.forEach((childSnapshot) => {
                const propriedade = childSnapshot.val();
                propriedade.id = childSnapshot.key;
                
                // Aplicar filtros adicionais
                let passarFiltros = true;
                
                if (filtros.tipo && propriedade.tipo !== filtros.tipo) {
                    passarFiltros = false;
                }
                
                if (filtros.minTamanho && propriedade.tamanhoAlqueires < filtros.minTamanho) {
                    passarFiltros = false;
                }
                
                if (filtros.maxValor && propriedade.valorMensal > filtros.maxValor) {
                    passarFiltros = false;
                }
                
                if (passarFiltros) {
                    propriedades.push(propriedade);
                }
            });
            
            return propriedades;
            
        } catch (error) {
            console.error('Erro ao buscar propriedades:', error);
            throw error;
        }
    },
    
    // Formatar dados para exibição
    formatarTipo: function(tipo) {
        const tipos = {
            'sitio': 'Sítio',
            'chacara': 'Chácara',
            'fazenda': 'Fazenda',
            'lote': 'Lote Rural'
        };
        return tipos[tipo] || tipo;
    },
    
    formatarEstrutura: function(estrutura) {
        const estruturas = {
            'agua': 'Água (Poço/Rio)',
            'energia': 'Energia Elétrica',
            'casa': 'Casa Sede',
            'curral': 'Curral',
            'maquinario': 'Maquinário Incluso',
            'cerca': 'Cercada',
            'garagem': 'Garagem',
            'frigorifico': 'Frigorífico'
        };
        return estruturas[estrutura] || estrutura;
    },
    
    // Validar CEP
    buscarCEP: async function(cep) {
        try {
            cep = cep.replace(/\D/g, '');
            
            if (cep.length !== 8) {
                throw new Error('CEP inválido');
            }
            
            const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
            
            if (!response.ok) {
                throw new Error('Erro na requisição do CEP');
            }
            
            const data = await response.json();
            
            if (data.erro) {
                throw new Error('CEP não encontrado');
            }
            
            return {
                endereco: data.logradouro || '',
                bairro: data.bairro || '',
                cidade: data.localidade || '',
                estado: data.uf || '',
                cep: data.cep || cep
            };
            
        } catch (error) {
            console.error('Erro ao buscar CEP:', error);
            throw new Error('Erro ao buscar CEP: ' + error.message);
        }
    },
    
    // Buscar coordenadas por endereço
    buscarCoordenadas: async function(endereco, cidade, estado) {
        try {
            const enderecoCompleto = `${endereco}, ${cidade}, ${estado}, Brasil`;
            const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(enderecoCompleto)}&limit=1`;
            
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'RobertoMelloLocoes/1.0'
                }
            });
            
            if (!response.ok) {
                throw new Error('Erro na requisição de coordenadas');
            }
            
            const data = await response.json();
            
            if (data && data.length > 0) {
                return {
                    latitude: parseFloat(data[0].lat),
                    longitude: parseFloat(data[0].lon)
                };
            }
            
            throw new Error('Coordenadas não encontradas');
            
        } catch (error) {
            console.error('Erro ao buscar coordenadas:', error);
            // Retornar null em vez de lançar erro
            return null;
        }
    }
};

// Torna acessível globalmente
window.FirebaseHelpers = FirebaseHelpers;