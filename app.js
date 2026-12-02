const API_URL = "http://localhost:5000/api";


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
                window.location.href = "index.html";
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
    if (!usuario) window.location.href = "index.html";

    document.getElementById("userInfo").innerText = `${usuario.nome} (${usuario.tipo})`;

    if (usuario.tipo === "aluno") {
        document.getElementById("areaAluno").classList.remove("d-none");
    }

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

            const res = await fetch(`${API_URL}/pedidos`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                formPedido.reset();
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
    const pedidos = await res.json();
    const tbody = document.getElementById("tabelaPedidos");
    tbody.innerHTML = "";

    pedidos.forEach(p => {
        const botaoSecretaria = usuario.tipo === "secretaria" && p.status === "pendente"
            ? `<button onclick="concluirPedido(${p.id})" class="btn btn-sm btn-primary">Concluir</button>`
            : "-";

        tbody.innerHTML += `
            <tr>
                <td>#${p.id}</td>
                <td>${p.nome_aluno}</td>
                <td>${p.descricao}</td>
                <td>${p.date_added}</td>
                <td><span class="badge bg-warning text-dark">${p.status}</span></td>
                <td>${botaoSecretaria}</td>
            </tr>
        `;
    });
}

async function concluirPedido(id) {
    await fetch(`${API_URL}/pedidos/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "concluido" })
    });
    const usuario = JSON.parse(localStorage.getItem("usuario"));
    carregarPedidos(usuario);
}

function logout() {
    localStorage.removeItem("usuario");
    window.location.href = "index.html";
}
