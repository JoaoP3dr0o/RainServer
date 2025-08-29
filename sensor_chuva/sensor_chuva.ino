#include <Servo.h>

// Configurações do sistema
const int pinoSensorChuva = A0;
const int limiarChuva = 800;  // Ajuste conforme necessário
const int pinoServo = 9;

// Limites do servo (ajuste para seu modelo específico)
const int POSICAO_SECO = 90;    // Posição normal (sem chuva)
const int POSICAO_CHUVA = 0;  // Posição quando chovendo
const int ATRASO_MOVIMENTO = 20; // Tempo entre passos (ms)

Servo meuServo;
bool chuvaDetectada = false;
bool movimentoCompleto = true;

enum EstadoControle { AUTOMATICO, MANUAL };
EstadoControle estadoControle = AUTOMATICO;
int posicaoManual = POSICAO_SECO;

void setup() {
  Serial.begin(9600);
  meuServo.attach(pinoServo);
  meuServo.write(POSICAO_SECO); // Posição inicial
  delay(1000);
  Serial.println("Sistema iniciado - Posição inicial: Seco");
}

void loop() {
  // Leitura da serial para comando manual
  if (Serial.available() > 0) {
    String comando = Serial.readStringUntil('\n');
    comando.trim();

    if (comando.startsWith("MANUAL:")) {
      int pos = comando.substring(7).toInt();
      if (pos == POSICAO_SECO || pos == POSICAO_CHUVA) {
        estadoControle = MANUAL;
        posicaoManual = pos;
        Serial.print("Comando manual recebido: mover para ");
        Serial.println(pos);
      } else {
        Serial.println("Posição manual inválida");
      }
    } else if (comando == "AUTO") {
      estadoControle = AUTOMATICO;
      Serial.println("Voltando ao modo automático");
    }
  }

  if (estadoControle == AUTOMATICO) {
    int leitura = analogRead(pinoSensorChuva);
    bool novaLeitura = (leitura < limiarChuva);
    Serial.println("Valor sensor: " + String(leitura));

    if (novaLeitura != chuvaDetectada) {
      chuvaDetectada = novaLeitura;
      movimentoCompleto = false;

      if (chuvaDetectada) {
        moverServo(POSICAO_SECO, POSICAO_CHUVA);
        Serial.println("Chuva detectada! Ativando proteção");
      } else {
        moverServo(POSICAO_CHUVA, POSICAO_SECO);
        Serial.println("Chuva cessou. Retornando à posição normal");
      }

      movimentoCompleto = true;
    }
     } else if (estadoControle == MANUAL) {
    int posAtual = meuServo.read();

    if (posAtual != posicaoManual) {
      moverServo(posAtual, posicaoManual);
      Serial.println("Manual: " + String(posicaoManual));
    } else {
      Serial.println("Manual: " + String(posicaoManual));
    }

    // Após executar, volta automaticamente ao modo automático
    estadoControle = AUTOMATICO;
    Serial.println("Voltando automaticamente ao modo automático");
  }



  delay(500);
}

void moverServo(int inicio, int fim) {
  int passo = (fim > inicio) ? 1 : -1;

  for (int pos = inicio; pos != fim; pos += passo) {
    meuServo.write(pos);
    delay(ATRASO_MOVIMENTO);

    if (pos < 0 || pos > 180) {
      break;
    }
  }

  meuServo.write(fim);
  delay(100);
}
