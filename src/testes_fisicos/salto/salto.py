import sys, cv2, mediapipe as mp

video = cv2.VideoCapture(sys.argv[1])
fps = video.get(cv2.CAP_PROP_FPS)
pose = mp.solutions.pose.Pose()
L = mp.solutions.pose.PoseLandmark

alturas_pe = []  # altura dos tornozelos por quadro (0 = topo, 1 = base)
while True:
    ok, quadro = video.read()
    if not ok:
        break
    res = pose.process(cv2.cvtColor(quadro, cv2.COLOR_BGR2RGB))
    if res.pose_landmarks:
        lm = res.pose_landmarks.landmark
        alturas_pe.append((lm[L.LEFT_ANKLE].y + lm[L.RIGHT_ANKLE].y) / 2)
    else:
        alturas_pe.append(None)

validos = [y for y in alturas_pe if y is not None]
chao = sorted(validos)[-len(validos) // 4]  # posição típica do pé no chão
limiar = chao - 0.02                         # acima disso conta como no ar

no_ar = [y is not None and y < limiar for y in alturas_pe]
inicio = no_ar.index(True)
fim = inicio
while fim < len(no_ar) and no_ar[fim]:
    fim += 1

t = (fim - inicio) / fps
altura_cm = 9.81 * t ** 2 / 8 * 100
print(f"Tempo de voo: {t:.3f} s")
print(f"Salto vertical: {altura_cm:.1f} cm")
