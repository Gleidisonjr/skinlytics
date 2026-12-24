import numpy as np, pyarrow as pa, pyarrow.parquet as pq, pytest
from skinlytics import moeda

def parte(caminho, taxa, n=3000):
    centavos = np.random.default_rng(1).integers(3, 1200, n)
    pq.write_table(pa.table({"centavos": pa.array(np.round(centavos * taxa, 1), pa.float32()), "vendas": pa.array([1] * n, pa.int32())}), caminho)
    return caminho

@pytest.mark.parametrize("taxa", [1.0, 1.3985, 1.4349])
def test_acha_a_taxa(tmp_path, taxa):
    assert moeda.fator(parte(tmp_path / "p.parquet", taxa)) == pytest.approx(taxa, abs=0.0001)

def test_parte_pequena_usa_a_vizinha(tmp_path):
    a, b = parte(tmp_path / "a.parquet", 1.4349), parte(tmp_path / "b.parquet", 1.4349, 20)
    assert len(set(moeda.fatores([a, b]).values())) == 1
