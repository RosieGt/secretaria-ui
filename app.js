const API_URL = "http://localhost:5000/api";

let todosPedidos = [];
let pedidosFiltrados = [];
let paginaAtual = 1;
const ITENS_POR_PAGINA = 10;

// --- 0. TELA INICIAL (index.html) ---
const heroBotoes = document.getElementById("heroBotoes");
const navBotoes = document.getElementById("navBotoes");
if (heroBotoes && navBotoes) {
    const usuarioLogado = JSON.parse(localStorage.getItem("usuario"));
    if (usuarioLogado) {
        heroBotoes.innerHTML = `<a href="painel.html" class="btn btn-light btn-lg px-4 fw-bold shadow text-primary">Acessar Meus Pedidos</a>`;
        navBotoes.innerHTML = `
            <a href="painel.html" class="btn btn-light btn-sm rounded-pill px-3 fw-bold text-primary">Ir para o Painel</a>
            <button onclick="logout()" class="btn btn-outline-light btn-sm rounded-pill px-3">Sair</button>
        `;
    }
}

// --- 1. TELA DE CADASTRO (cadastro.html) ---
const formCadastro = document.getElementById("formCadastro");
if (formCadastro) {
    formCadastro.addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            nome: document.getElementById("cadNome").value,
            email: document.getElementById("cadEmail").value,
            senha: document.getElementById("cadSenha").value
        };

        try {
            const res = await fetch(`${API_URL}/cadastro`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            alert(data.mensagem || data.erro);
            
            if (res.ok) {
                formCadastro.reset();
                window.location.href = "login.html";
            }
        } catch (err) {
            alert("Erro ao conectar com a API. Verifique se o Python está rodando.");
            console.error(err);
        }
    });
}


const formLogin = document.getElementById("formLogin");
if (formLogin) {
    formLogin.addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            email: document.getElementById("loginEmail").value,
            senha: document.getElementById("loginSenha").value
        };

        try {
            const res = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (res.ok) {
                localStorage.setItem("usuario", JSON.stringify(data.usuario));
                window.location.href = "painel.html";
            } else {
                alert(data.erro);
            }
        } catch (err) {
            alert("Erro ao conectar com a API. Verifique se o Python está rodando.");
            console.error(err);
        }
    });
}


if (window.location.pathname.includes("painel.html")) {
    const usuario = JSON.parse(localStorage.getItem("usuario"));
    if (!usuario) window.location.href = "login.html";

    document.getElementById("userInfo").innerText = `${usuario.nome} (${usuario.tipo})`;

    carregarPedidos(usuario);

    
    const formPedido = document.getElementById("formPedido");
    if (formPedido) {
        formPedido.addEventListener("submit", async (e) => {
            e.preventDefault();
            const payload = {
                nome_aluno: document.getElementById("nomeAluno").value,
                dt_nascimento: document.getElementById("dtNascimento").value,
                conclusao: document.getElementById("conclusao").value,
                nome_mae: document.getElementById("nomeMae").value,
                nr_tel_celular: document.getElementById("celular").value,
                descricao: document.getElementById("descricao").value,
                owner: usuario.email
            };

            try {
                const res = await fetch(`${API_URL}/pedidos`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                if (res.ok) {
                    alert("Solicitação enviada com sucesso!");
                    formPedido.reset();
                    carregarPedidos(usuario);
                } else {
                    const erro = await res.json();
                    alert("Erro ao salvar pedido: " + (erro.erro || "Verifique os dados."));
                }
            } catch (err) {
                alert("Erro ao conectar com a API.");
                console.error(err);
            }
        });
    }

   
    function executarBusca() {
        const termo = document.getElementById("inputBusca").value.toLowerCase();
        pedidosFiltrados = todosPedidos.filter(p =>
            p.nome_aluno.toLowerCase().includes(termo) ||
            (p.nr_tel_celular && p.nr_tel_celular.toLowerCase().includes(termo)) ||
            p.id.toString().includes(termo) ||
            p.status.toLowerCase().includes(termo)
        );
        paginaAtual = 1;
        renderizarTabela();
    }

    const inputBusca = document.getElementById("inputBusca");
    const btnBuscar = document.getElementById("btnBuscar");
    if (inputBusca) inputBusca.addEventListener("input", executarBusca);
    if (btnBuscar) btnBuscar.addEventListener("click", executarBusca);

    
    const formEditarPedido = document.getElementById("formEditarPedido");
    if (formEditarPedido) {
        formEditarPedido.addEventListener("submit", async (e) => {
            e.preventDefault();
            const id = document.getElementById("editId").value;
            const payload = {
                nome_aluno: document.getElementById("editNomeAluno").value,
                dt_nascimento: document.getElementById("editDtNascimento").value,
                conclusao: document.getElementById("editConclusao").value,
                nome_mae: document.getElementById("editNomeMae").value,
                nr_tel_celular: document.getElementById("editCelular").value,
                descricao: document.getElementById("editDescricao").value,
                status: document.getElementById("editStatus").value
            };

            const res = await fetch(`${API_URL}/pedidos/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                bootstrap.Modal.getInstance(document.getElementById("modalEditar")).hide();
                carregarPedidos(usuario);
            }
        });
    }
}

async function carregarPedidos(usuario) {
    const url = usuario.tipo === "aluno" 
        ? `${API_URL}/pedidos?owner=${usuario.email}` 
        : `${API_URL}/pedidos`;

    const res = await fetch(url);
    todosPedidos = await res.json();
    pedidosFiltrados = [...todosPedidos];
    renderizarTabela();
}

function renderizarTabela() {
    const usuario = JSON.parse(localStorage.getItem("usuario"));
    const tbody = document.getElementById("tabelaPedidos");
    tbody.innerHTML = "";

    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
    const fim = inicio + ITENS_POR_PAGINA;
    const pedidosPagina = pedidosFiltrados.slice(inicio, fim);

    pedidosPagina.forEach(p => {
        
        const isConcluido = p.status.toLowerCase() === "concluido" || p.status.toLowerCase() === "concluída";
        const badgeStatus = isConcluido
            ? `<span class="badge bg-success">Concluída</span>`
            : `<span class="badge bg-warning text-dark">Pendente</span>`;

        const btnConcluir = (usuario.tipo === "secretaria" && !isConcluido)
            ? `<button onclick="concluirPedido(${p.id})" class="btn btn-sm btn-success" title="Concluir"><i class="bi bi-check-lg"></i>Concluir</button>`
            : "";

        tbody.innerHTML += `
            <tr>
                <td>#${p.id}</td>
                <td>${p.nome_aluno}</td>
                <td>${p.nr_tel_celular || "-"}</td>
                <td>${p.date_added}</td>
                <td>${badgeStatus}</td>
                <td>
                    <div class="btn-group btn-group-sm" role="group">
                        ${btnConcluir}
                        <button onclick="abrirDetalhar(${p.id})" class="btn btn-info text-white" title="Detalhar"><i class="bi bi-eye"></i>Detalhar</button>
                        <button onclick="abrirEditar(${p.id})" class="btn btn-warning" title="Editar"><i class="bi bi-pencil"></i>Editar</button>
                        <button onclick="excluirPedido(${p.id})" class="btn btn-danger" title="Excluir"><i class="bi bi-trash"></i>Excluir</button>
                    </div>
                </td>
            </tr>
        `;
    });

    renderizarPaginacao();
}

function renderizarPaginacao() {
    const totalItens = pedidosFiltrados.length;
    const totalPaginas = Math.ceil(totalItens / ITENS_POR_PAGINA) || 1;
    const paginacaoEl = document.getElementById("paginacao");
    const infoEl = document.getElementById("infoPaginacao");

    infoEl.innerText = `Mostrando ${Math.min(totalItens, ITENS_POR_PAGINA)} de ${totalItens} registro(s) — Página ${paginaAtual} de ${totalPaginas}`;
    paginacaoEl.innerHTML = "";

    // Botão Anterior
    paginacaoEl.innerHTML += `
        <li class="page-item ${paginaAtual === 1 ? "disabled" : ""}">
            <button class="page-link" onclick="mudarPagina(${paginaAtual - 1})">Anterior</button>
        </li>
    `;

    for (let i = 1; i <= totalPaginas; i++) {
        paginacaoEl.innerHTML += `
            <li class="page-item ${i === paginaAtual ? "active" : ""}">
                <button class="page-link" onclick="mudarPagina(${i})">${i}</button>
            </li>
        `;
    }

    // Botão Próximo
    paginacaoEl.innerHTML += `
        <li class="page-item ${paginaAtual === totalPaginas ? "disabled" : ""}">
            <button class="page-link" onclick="mudarPagina(${paginaAtual + 1})">Próximo</button>
        </li>
    `;
}

function mudarPagina(novaPagina) {
const totalPaginas = Math.ceil(pedidosFiltrados.length / ITENS_POR_PAGINA) || 1;
    if (novaPagina >= 1 && novaPagina <= totalPaginas) {
    paginaAtual = novaPagina;
    renderizarTabela();
    }
    }
    function abrirDetalhar(id) {
    const p = todosPedidos.find(item => item.id === id);
    if (!p) return;
    document.getElementById("detId").innerText = p.id;
    document.getElementById("detAluno").innerText = p.nome_aluno;
    document.getElementById("detNascimento").innerText = p.dt_nascimento || "-";
    document.getElementById("detMae").innerText = p.nome_mae || "-";
    document.getElementById("detTelefone").innerText = p.nr_tel_celular || "-";
    document.getElementById("detConclusao").innerText = p.conclusao;
    document.getElementById("detDescricao").innerText = p.descricao;
    document.getElementById("detData").innerText = p.date_added;
    document.getElementById("detStatus").innerText = p.status.toLowerCase() === "concluido" ? "Concluída" : "Pendente";
    new bootstrap.Modal(document.getElementById("modalDetalhar")).show();
    }
    function abrirEditar(id) {
    const p = todosPedidos.find(item => item.id === id);
    const usuario = JSON.parse(localStorage.getItem("usuario"));
    if (!p) return;
    document.getElementById("editId").value = p.id;
    document.getElementById("editIdTitulo").innerText = p.id;
    document.getElementById("editNomeAluno").value = p.nome_aluno;
    document.getElementById("editDtNascimento").value = p.dt_nascimento || "";
    document.getElementById("editConclusao").value = p.conclusao;
    document.getElementById("editNomeMae").value = p.nome_mae || "";
    document.getElementById("editCelular").value = p.nr_tel_celular || "";
    document.getElementById("editDescricao").value = p.descricao;
    document.getElementById("editStatus").value = p.status;

const divStatus = document.getElementById("divEditStatus");
    if (usuario.tipo === "secretaria") {
    divStatus.classList.remove("d-none");
    } else {
    divStatus.classList.add("d-none");
    }
    new bootstrap.Modal(document.getElementById("modalEditar")).show();
    }
async function concluirPedido(id) {
    await fetch(`${API_URL}/pedidos/${id}`/status, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "concluido" })
    });
    const usuario = JSON.parse(localStorage.getItem("usuario"));
    carregarPedidos(usuario);
}
async function excluirPedido(id) {
    if (!confirm('Tem certeza que deseja excluir o pedido #${id}?')) return;
    const res = await fetch(`${API_URL}/pedidos/${id}`, {
    method: "DELETE"
    });
    if (res.ok) {
    const usuario = JSON.parse(localStorage.getItem("usuario"));
    carregarPedidos(usuario);
    }
}
function logout() {
    localStorage.removeItem("usuario");
    window.location.href = "index.html";
}
