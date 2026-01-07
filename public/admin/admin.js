class AdminApp {
    constructor() {
        this.fotosSelecionadas = [];
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.carregarCorretores();
        this.carregarFromLocalStorage();
    }

    setupEventListeners() {
        // Buscar CEP
        document.getElementById('btnBuscarCEP')?.addEventListener('click', () => {
            this.buscarCEP();
        });

        // CEP autocomplete
        document.getElementById('cep')?.addEventListener('blur', () => {
            this.buscarCEP();
        });

        // Usar GPS
        document.getElementById('btnUsarGPS')?.addEventListener('click', () => {
            this.obterCoordenadasGPS();
        });

        // Upload de fotos
        document.getElementById('btnSelecionarFotos')?.addEventListener('click', () => {
            document.getElementById('inputFotos').click();
        });

        document.getElementById('inputFotos')?.addEventListener('change', (e) => {
            this.processarFotos(e.target.files);
        });

        // Drag and drop
        const uploadArea = document.getElementById('uploadArea');
        if (uploadArea) {
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.style.borderColor = '#1a237e';
                uploadArea.style.background = '#f0f0f0';
            });

            uploadArea.addEventListener('dragleave', () => {
                uploadArea.style.borderColor = '#ccc';
                uploadArea.style.background = '#fafafa';
            });

            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.style.borderColor = '#ccc';
                uploadArea.style.background = '#fafafa';
                
                if (e.dataTransfer.files.length) {
                    this.processarFotos(e.dataTransfer.files);
                }
            });
        }

        // Salvar formulário
        document.getElementById('formCadastro')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.salvarPropriedade();
        });

        // Cancelar
        document.getElementById('btnCancelar')?.addEventListener('click', () => {
            if (confirm('Tem certeza que deseja cancelar? Todas as alterações serão perdidas.')) {
                window.location.href = 'listagem.html';
            }
        });

        // Salvar rascunho ao sair
        window.addEventListener('beforeunload', (e) => {
            if (this.formularioModificado()) {
                this.salvarRascunho();
                e.returnValue = 'Você tem alterações não salvas. Deseja realmente sair?';
            }
        });
    }

    async carregarCorretores() {
        try {
            const select = document.getElementById('corretor');
            if (!select) return;

            const snapshot = await corretoresRef.get();
            select.innerHTML = '<option value="">Selecione...</option>';

            snapshot.forEach(doc => {
                const corretor = doc.data();
                const option = document.createElement('option');
                option.value = doc.id;
                option.textContent = `${corretor.nome} - ${corretor.creci || 'Sem CRECI'}`;
                select.appendChild(option);
            });
        } catch (error) {
            console.error('Erro ao carregar corretores:', error);
        }
    }

    async buscarCEP() {
        const cepInput = document.getElementById('cep');
        const cep = cepInput.value.replace(/\D/g, '');

        if (cep.length !== 8) {
            alert('CEP inválido! Deve conter 8 dígitos.');
            return;
        }

        try {
            cepInput.disabled = true;
            const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
            const data = await response.json();

            if (data.erro) {
                throw new Error('CEP não encontrado');
            }

            // Preencher campos
            document.getElementById('endereco').value = data.logradouro;
            document.getElementById('bairro').value = data.bairro;
            document.getElementById('cidade').value = data.localidade;
            document.getElementById('estado').value = data.uf;

            // Buscar coordenadas aproximadas
            await this.buscarCoordenadasPorEndereco(data);

        } catch (error) {
            console.error('Erro ao buscar CEP:', error);
            alert('Não foi possível encontrar o endereço. Por favor, preencha manualmente.');
        } finally {
            cepInput.disabled = false;
        }
    }

    async buscarCoordenadasPorEndereco(enderecoData) {
        try {
            const enderecoFormatado = `${enderecoData.logradouro}, ${enderecoData.bairro}, ${enderecoData.localidade} - ${enderecoData.uf}`;
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(enderecoFormatado)}&limit=1`
            );
            
            const data = await response.json();
            
            if (data && data.length > 0) {
                document.getElementById('latitude').value = parseFloat(data[0].lat).toFixed(6);
                document.getElementById('longitude').value = parseFloat(data[0].lon).toFixed(6);
            }
        } catch (error) {
            console.error('Erro ao buscar coordenadas:', error);
            // Não alerta o usuário, apenas usa valores padrão
        }
    }

    async obterCoordenadasGPS() {
        const btn = document.getElementById('btnUsarGPS');
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Obtendo GPS...';
        btn.disabled = true;

        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 10000
                });
            });

            document.getElementById('latitude').value = position.coords.latitude.toFixed(6);
            document.getElementById('longitude').value = position.coords.longitude.toFixed(6);

            btn.innerHTML = '<i class="fas fa-check"></i> GPS obtido!';
            setTimeout(() => {
                btn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Usar GPS para coordenadas';
                btn.disabled = false;
            }, 2000);

        } catch (error) {
            console.error('Erro ao obter GPS:', error);
            alert('Não foi possível obter a localização via GPS. Verifique as permissões do navegador.');
            btn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Usar GPS para coordenadas';
            btn.disabled = false;
        }
    }

    processarFotos(files) {
        const preview = document.getElementById('previewFotos');
        
        Array.from(files).forEach(file => {
            if (!file.type.startsWith('image/')) {
                alert(`${file.name} não é uma imagem válida.`);
                return;
            }

            if (this.fotosSelecionadas.length >= 20) {
                alert('Máximo de 20 fotos atingido.');
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                const foto = {
                    id: Date.now() + Math.random(),
                    file: file,
                    url: e.target.result
                };
                
                this.fotosSelecionadas.push(foto);
                this.atualizarPreview();
            };
            reader.readAsDataURL(file);
        });
    }

    atualizarPreview() {
        const preview = document.getElementById('previewFotos');
        preview.innerHTML = '';

        this.fotosSelecionadas.forEach((foto, index) => {
            const div = document.createElement('div');
            div.className = 'foto-preview';
            
            div.innerHTML = `
                <img src="${foto.url}" alt="Preview ${index + 1}">
                <button type="button" class="remover-foto" data-id="${foto.id}">
                    <i class="fas fa-times"></i>
                </button>
            `;
            
            preview.appendChild(div);
        });

        // Adicionar eventos para remover fotos
        preview.querySelectorAll('.remover-foto').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = btn.dataset.id;
                this.fotosSelecionadas = this.fotosSelecionadas.filter(f => f.id != id);
                this.atualizarPreview();
            });
        });
    }

    async salvarPropriedade() {
        const btnSalvar = document.getElementById('btnSalvar');
        btnSalvar.disabled = true;
        btnSalvar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';

        try {
            // Coletar dados do formulário
            const dados = {
                titulo: document.getElementById('titulo').value.trim(),
                tipo: document.getElementById('tipo').value,
                tamanhoAlqueires: parseFloat(document.getElementById('tamanho').value),
                descricao: document.getElementById('descricao').value.trim(),
                
                endereco: document.getElementById('endereco').value.trim(),
                bairro: document.getElementById('bairro').value.trim(),
                cidade: document.getElementById('cidade').value.trim(),
                estado: document.getElementById('estado').value,
                cep: document.getElementById('cep').value.trim(),
                
                localizacao: {
                    latitude: parseFloat(document.getElementById('latitude').value),
                    longitude: parseFloat(document.getElementById('longitude').value)
                },
                
                estruturas: Array.from(document.querySelectorAll('input[name="estrutura"]:checked'))
                    .map(cb => cb.value),
                
                valorMensal: parseFloat(document.getElementById('valorMensal').value),
                corretorId: document.getElementById('corretor').value,
                telefoneContato: document.getElementById('telefoneContato').value.trim(),
                
                dataCadastro: new Date().toISOString(),
                dataAtualizacao: new Date().toISOString(),
                ativo: true,
                visualizacoes: 0
            };

            // Validar dados
            if (!this.validarDados(dados)) {
                throw new Error('Por favor, preencha todos os campos obrigatórios.');
            }

            // Upload das fotos
            const fotosUrls = await this.uploadFotos();
            dados.fotos = fotosUrls;

            // Salvar no Firebase
            const docRef = await propriedadesRef.add(dados);
            
            console.log('Propriedade salva com ID:', docRef.id);
            
            // Limpar localStorage
            localStorage.removeItem('rascunhoPropriedade');
            
            // Redirecionar
            alert('Propriedade cadastrada com sucesso!');
            window.location.href = `listagem.html`;
            
        } catch (error) {
            console.error('Erro ao salvar propriedade:', error);
            alert('Erro ao salvar: ' + error.message);
            btnSalvar.disabled = false;
            btnSalvar.innerHTML = '<i class="fas fa-save"></i> Salvar Propriedade';
        }
    }

    validarDados(dados) {
        if (!dados.titulo || dados.titulo.length < 5) return false;
        if (!dados.tipo) return false;
        if (!dados.tamanhoAlqueires || dados.tamanhoAlqueires <= 0) return false;
        if (!dados.descricao || dados.descricao.length < 20) return false;
        if (!dados.endereco) return false;
        if (!dados.cidade || !dados.estado) return false;
        if (!dados.cep || dados.cep.length < 8) return false;
        if (!dados.localizacao.latitude || !dados.localizacao.longitude) return false;
        if (!dados.valorMensal || dados.valorMensal <= 0) return false;
        if (!dados.corretorId) return false;
        if (!dados.telefoneContato) return false;
        
        return true;
    }

    async uploadFotos() {
        if (this.fotosSelecionadas.length === 0) {
            return [];
        }

        const uploads = this.fotosSelecionadas.map(async (foto, index) => {
            const nomeArquivo = `propriedades/${Date.now()}_${index}_${foto.file.name}`;
            const ref = storage.ref().child(nomeArquivo);
            await ref.put(foto.file);
            return await ref.getDownloadURL();
        });

        return await Promise.all(uploads);
    }

    salvarRascunho() {
        const dados = {
            titulo: document.getElementById('titulo')?.value || '',
            tipo: document.getElementById('tipo')?.value || '',
            tamanho: document.getElementById('tamanho')?.value || '',
            descricao: document.getElementById('descricao')?.value || '',
            cep: document.getElementById('cep')?.value || '',
            endereco: document.getElementById('endereco')?.value || '',
            bairro: document.getElementById('bairro')?.value || '',
            cidade: document.getElementById('cidade')?.value || '',
            estado: document.getElementById('estado')?.value || '',
            latitude: document.getElementById('latitude')?.value || '',
            longitude: document.getElementById('longitude')?.value || '',
            valorMensal: document.getElementById('valorMensal')?.value || '',
            telefoneContato: document.getElementById('telefoneContato')?.value || '',
            estruturas: Array.from(document.querySelectorAll('input[name="estrutura"]:checked'))
                .map(cb => cb.value),
            fotos: this.fotosSelecionadas.map(f => ({
                id: f.id,
                name: f.file.name
            }))
        };

        localStorage.setItem('rascunhoPropriedade', JSON.stringify(dados));
    }

    carregarFromLocalStorage() {
        const rascunho = localStorage.getItem('rascunhoPropriedade');
        if (!rascunho) return;

        const dados = JSON.parse(rascunho);
        
        // Preencher campos
        Object.keys(dados).forEach(key => {
            if (key === 'estruturas') {
                // Marcar checkboxes
                dados[key].forEach(valor => {
                    const checkbox = document.querySelector(`input[name="estrutura"][value="${valor}"]`);
                    if (checkbox) checkbox.checked = true;
                });
            } else if (key !== 'fotos') {
                const campo = document.getElementById(key);
                if (campo) campo.value = dados[key];
            }
        });

        // Mostrar notificação
        this.mostrarNotificacaoRascunho();
    }

    mostrarNotificacaoRascunho() {
        const notificacao = document.createElement('div');
        notificacao.className = 'notificacao-rascunho';
        notificacao.innerHTML = `
            <i class="fas fa-save"></i>
            <span>Existe um rascunho não salvo. <a href="#" id="carregarRascunho">Carregar</a> ou 
            <a href="#" id="descartarRascunho">Descartar</a></span>
        `;
        
        document.querySelector('.admin-content').prepend(notificacao);
        
        document.getElementById('carregarRascunho')?.addEventListener('click', (e) => {
            e.preventDefault();
            notificacao.remove();
        });
        
        document.getElementById('descartarRascunho')?.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('rascunhoPropriedade');
            notificacao.remove();
            location.reload();
        });
    }

    formularioModificado() {
        // Verificar se algum campo foi modificado
        const campos = ['titulo', 'tipo', 'tamanho', 'descricao', 'cep', 'endereco', 
                       'bairro', 'cidade', 'estado', 'latitude', 'longitude', 
                       'valorMensal', 'telefoneContato'];
        
        return campos.some(id => {
            const campo = document.getElementById(id);
            return campo && campo.value.trim() !== '';
        }) || this.fotosSelecionadas.length > 0;
    }
}

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
    const adminApp = new AdminApp();
});